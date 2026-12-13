import base64
import calendar
import re
import uuid
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from ..ai_client import (
    AnalyzedItem,
    AnalyzeMealRequest,
    AnalyzeMealResponse,
    UnrecognizedFoodException,
    analyze_meal_with_fallback,
    recompute_totals,
)
from ..config import Settings, get_settings
from ..rate_limit import limiter
from ..supabase_client import AuthUser, SupabaseGateway, get_current_user, get_supabase

router = APIRouter(prefix="/api/meals", tags=["meals"])


class CreateMealBody(BaseModel):
    log_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    input_type: Literal["text", "photo", "manual"]
    raw_text: str | None = None
    image_url: str | None = None
    image_base64: str | None = None
    mime_type: str = "image/jpeg"
    title: str = Field(min_length=1)
    nutrition_note: str | None = None
    items: list[AnalyzedItem] = Field(min_length=1)


class UpdateMealBody(BaseModel):
    title: str = Field(min_length=1)
    log_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    items: list[AnalyzedItem] = Field(min_length=1)


@router.post("/analyze", response_model=AnalyzeMealResponse)
@limiter.limit("10/minute")
async def analyze_meal_endpoint(
    request: Request,
    body: AnalyzeMealRequest,
    _user: AuthUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    try:
        return await analyze_meal_with_fallback(
            body,
            gemini_key=settings.gemini_api_key,
            gemini_model=settings.gemini_model,
            groq_key=settings.groq_api_key,
            openrouter_key=settings.openrouter_api_key,
        )
    except UnrecognizedFoodException as exc:
        return JSONResponse(
            status_code=422,
            content={"error": "UNRECOGNIZED_FOOD", "message": exc.message},
        )


@router.get("")
async def list_meals(
    date: str = Query(..., pattern=r"^\d{4}-\d{2}-\d{2}$"),
    user: AuthUser = Depends(get_current_user),
    supabase: SupabaseGateway = Depends(get_supabase),
):
    meals = await supabase.rest_get(
        "meals",
        params={
            "user_id": f"eq.{user.id}",
            "log_date": f"eq.{date}",
            "select": "*,meal_items(*)",
            "order": "logged_at.desc",
        },
    )
    return {"meals": meals}


@router.get("/history-dates")
async def list_logged_dates(
    month: str = Query(..., pattern=r"^\d{4}-\d{2}$"),
    user: AuthUser = Depends(get_current_user),
    supabase: SupabaseGateway = Depends(get_supabase),
):
    year, mon = map(int, month.split("-"))
    last_day = calendar.monthrange(year, mon)[1]
    rows = await supabase.rest_get(
        "meals",
        params={
            "user_id": f"eq.{user.id}",
            "and": f"(log_date.gte.{month}-01,log_date.lte.{month}-{last_day:02d})",
            "select": "log_date",
        },
    )
    dates = sorted({r["log_date"] for r in rows})
    return {"dates": dates}


@router.post("", status_code=201)
async def create_meal_endpoint(
    body: CreateMealBody,
    user: AuthUser = Depends(get_current_user),
    supabase: SupabaseGateway = Depends(get_supabase),
):
    stored_image_url = body.image_url
    if body.image_base64 and not stored_image_url:
        cleaned = re.sub(r"^data:image/\w+;base64,", "", body.image_base64)
        ext = "png" if "png" in body.mime_type else "webp" if "webp" in body.mime_type else "jpg"
        object_path = f"{user.id}/{uuid.uuid4().hex}.{ext}"
        stored_image_url = await supabase.upload_storage_object(
            "meal-photos",
            object_path,
            base64.b64decode(cleaned),
            content_type=body.mime_type,
        )

    totals = recompute_totals(body.items)
    inserted_meals = await supabase.rest_post(
        "meals",
        payload={
            "user_id": user.id,
            "log_date": body.log_date,
            "input_type": body.input_type,
            "raw_text": body.raw_text,
            "image_url": stored_image_url,
            "title": body.title,
            "total_calories": totals.calories,
            "total_carbs_g": totals.carbs_g,
            "total_protein_g": totals.protein_g,
            "total_fat_g": totals.fat_g,
            "nutrition_note": body.nutrition_note,
        },
    )
    meal = inserted_meals[0]
    item_rows = [
        {
            "meal_id": meal["id"],
            "name": it.name,
            "estimated_grams": it.estimated_grams,
            "calories": it.calories,
            "carbs_g": it.carbs_g,
            "protein_g": it.protein_g,
            "fat_g": it.fat_g,
        }
        for it in body.items
    ]
    inserted_items = await supabase.rest_post("meal_items", payload=item_rows)
    return {"meal": {**meal, "meal_items": inserted_items}}


@router.patch("/{meal_id}")
async def update_meal_endpoint(
    meal_id: str,
    body: UpdateMealBody,
    user: AuthUser = Depends(get_current_user),
    supabase: SupabaseGateway = Depends(get_supabase),
):
    totals = recompute_totals(body.items)
    patch: dict = {
        "title": body.title,
        "total_calories": totals.calories,
        "total_carbs_g": totals.carbs_g,
        "total_protein_g": totals.protein_g,
        "total_fat_g": totals.fat_g,
    }
    if body.log_date:
        patch["log_date"] = body.log_date

    updated = await supabase.rest_patch(
        "meals",
        params={"id": f"eq.{meal_id}", "user_id": f"eq.{user.id}"},
        payload=patch,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Meal not found.")

    await supabase.rest_delete("meal_items", params={"meal_id": f"eq.{meal_id}"})
    item_rows = [
        {
            "meal_id": meal_id,
            "name": it.name,
            "estimated_grams": it.estimated_grams,
            "calories": it.calories,
            "carbs_g": it.carbs_g,
            "protein_g": it.protein_g,
            "fat_g": it.fat_g,
        }
        for it in body.items
    ]
    inserted_items = await supabase.rest_post("meal_items", payload=item_rows)
    return {"meal": {**updated[0], "meal_items": inserted_items}}


@router.delete("/{meal_id}", status_code=204)
async def delete_meal_endpoint(
    meal_id: str,
    user: AuthUser = Depends(get_current_user),
    supabase: SupabaseGateway = Depends(get_supabase),
):
    await supabase.rest_delete(
        "meals",
        params={"id": f"eq.{meal_id}", "user_id": f"eq.{user.id}"},
    )

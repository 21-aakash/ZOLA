from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from ..nutrition import ActivityLevel, GoalType, Sex
from ..supabase_client import AuthUser, SupabaseGateway, get_current_user, get_supabase

router = APIRouter(prefix="/api/profile", tags=["profile"])


class ProfileGoalsPayload(BaseModel):
    full_name: str = Field(min_length=1, max_length=100)
    sex: Sex
    age: int = Field(ge=13, le=120)
    height_cm: float = Field(gt=50, lt=300)
    weight_kg: float = Field(gt=20, lt=500)
    activity_level: ActivityLevel
    goal: GoalType
    target_calories: int = Field(ge=800, le=10000)
    target_carbs_g: int = Field(ge=0)
    target_protein_g: int = Field(ge=0)
    target_fat_g: int = Field(ge=0)


@router.get("/goals")
async def get_goals(
    user: AuthUser = Depends(get_current_user),
    supabase: SupabaseGateway = Depends(get_supabase),
):
    rows = await supabase.rest_get(
        "user_profiles",
        params={"user_id": f"eq.{user.id}", "select": "*"},
    )
    return {"profile": rows[0] if rows else None}


@router.put("/goals")
async def upsert_goals(
    body: ProfileGoalsPayload,
    user: AuthUser = Depends(get_current_user),
    supabase: SupabaseGateway = Depends(get_supabase),
):
    row = {
        "user_id": user.id,
        **body.model_dump(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    saved = await supabase.rest_post(
        "user_profiles",
        payload=row,
        prefer="resolution=merge-duplicates,return=representation",
    )
    return {"profile": saved[0] if saved else row}

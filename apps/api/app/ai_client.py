import json
import re
from typing import Literal
import httpx
from fastapi import HTTPException
from pydantic import BaseModel, Field

SYSTEM_PROMPT = """You are a calm, accurate nutrition analyst.
Given a meal description and/or meal photo, identify each food or drink item, estimate its portion weight in grams, and estimate calories, carbohydrates (g), protein (g), and fat (g).
Support home-cooked and regional dishes from any cuisine.
If no food or drink is present or recognizable in the input, return:
{"recognized": false}
Otherwise return valid JSON matching this exact structure:
{
  "recognized": true,
  "title": "Short meal title",
  "items": [
    {
      "name": "Item name with quantity",
      "estimated_grams": 120,
      "calories": 320,
      "carbs_g": 60.0,
      "protein_g": 10.0,
      "fat_g": 4.0
    }
  ],
  "nutrition_note": "One brief, neutral sentence on what the meal provides.",
  "confidence": "low" | "medium" | "high"
}"""


class AnalyzedItem(BaseModel):
    name: str = Field(min_length=1)
    estimated_grams: float = Field(ge=0)
    calories: int = Field(ge=0)
    carbs_g: float = Field(ge=0)
    protein_g: float = Field(ge=0)
    fat_g: float = Field(ge=0)


class MealTotals(BaseModel):
    estimated_grams: float = Field(ge=0)
    calories: int = Field(ge=0)
    carbs_g: float = Field(ge=0)
    protein_g: float = Field(ge=0)
    fat_g: float = Field(ge=0)


class AnalyzeMealRequest(BaseModel):
    input_type: Literal["text", "photo"]
    text: str | None = None
    image_base64: str | None = None
    mime_type: str = "image/jpeg"


class AnalyzeMealResponse(BaseModel):
    title: str = Field(min_length=1)
    items: list[AnalyzedItem] = Field(min_length=1)
    totals: MealTotals
    nutrition_note: str | None = None
    confidence: Literal["low", "medium", "high"] = "medium"


class UnrecognizedFoodException(Exception):
    def __init__(self, message: str = "No food or drink found in this input.") -> None:
        super().__init__(message)
        self.message = message


def _round1(val: float) -> float:
    return round(val, 1)


def recompute_totals(items: list[AnalyzedItem]) -> MealTotals:
    return MealTotals(
        estimated_grams=_round1(sum(i.estimated_grams for i in items)),
        calories=sum(i.calories for i in items),
        carbs_g=_round1(sum(i.carbs_g for i in items)),
        protein_g=_round1(sum(i.protein_g for i in items)),
        fat_g=_round1(sum(i.fat_g for i in items)),
    )


def parse_gemini_payload(raw_text: str) -> AnalyzeMealResponse:
    data = json.loads(raw_text)
    if not data.get("recognized") or not data.get("items"):
        raise UnrecognizedFoodException(
            "Could not identify food items from the provided input. Please describe the meal or try a clearer photo."
        )

    items = [
        AnalyzedItem(
            name=str(it.get("name") or "Food item"),
            estimated_grams=max(0.0, _round1(float(it.get("estimated_grams") or 0))),
            calories=max(0, round(float(it.get("calories") or 0))),
            carbs_g=max(0.0, _round1(float(it.get("carbs_g") or 0))),
            protein_g=max(0.0, _round1(float(it.get("protein_g") or 0))),
            fat_g=max(0.0, _round1(float(it.get("fat_g") or 0))),
        )
        for it in data["items"]
    ]
    totals = recompute_totals(items)
    confidence = data.get("confidence") if data.get("confidence") in ("low", "medium", "high") else "medium"
    return AnalyzeMealResponse(
        title=str(data.get("title") or ", ".join(i.name for i in items)),
        items=items,
        totals=totals,
        nutrition_note=data.get("nutrition_note"),
        confidence=confidence,
    )


async def analyze_with_gemini(
    req: AnalyzeMealRequest,
    api_key: str,
    model: str = "gemini-3.5-flash-lite",
) -> AnalyzeMealResponse:
    if not api_key:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is not configured on the backend.")

    parts: list[dict[str, object]] = [{"text": SYSTEM_PROMPT}]
    if req.text and req.text.strip():
        parts.append({"text": f"Meal description: {req.text.strip()}"})
    if req.image_base64:
        cleaned = re.sub(r"^data:image/\w+;base64,", "", req.image_base64)
        parts.append({"inlineData": {"mimeType": req.mime_type, "data": cleaned}})

    if len(parts) == 1:
        raise UnrecognizedFoodException("Please provide a meal description or photo.")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            url,
            json={
                "contents": [{"role": "user", "parts": parts}],
                "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
            },
        )

    if resp.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"AI provider error: {resp.text}")

    payload = resp.json()
    raw_text = (
        payload.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [{}])[0]
        .get("text", "{}")
    )
    return parse_gemini_payload(raw_text)


async def _analyze_openai_compatible(
    req: AnalyzeMealRequest,
    endpoint: str,
    api_key: str,
    model: str,
) -> AnalyzeMealResponse:
    user_content: list[dict[str, object]] = []
    if req.text and req.text.strip():
        user_content.append({"type": "text", "text": f"Meal description: {req.text.strip()}"})
    if req.image_base64:
        data_uri = (
            req.image_base64
            if req.image_base64.startswith("data:")
            else f"data:{req.mime_type};base64,{req.image_base64}"
        )
        user_content.append({"type": "image_url", "image_url": {"url": data_uri}})

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            endpoint,
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "temperature": 0.2,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_content if req.image_base64 else (req.text or "")},
                ],
            },
        )

    if resp.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Fallback AI error: {resp.text}")

    raw_text = resp.json()["choices"][0]["message"]["content"]
    return parse_gemini_payload(raw_text)


async def analyze_meal_with_fallback(
    req: AnalyzeMealRequest,
    gemini_key: str = "",
    gemini_model: str = "gemini-3.5-flash-lite",
    groq_key: str = "",
    openrouter_key: str = "",
) -> AnalyzeMealResponse:
    """Tries Gemini primary, then Groq (text), then OpenRouter vision/text free fallback."""
    if not (req.text and req.text.strip()) and not req.image_base64:
        raise UnrecognizedFoodException("Please provide a meal description or photo.")

    if gemini_key:
        try:
            return await analyze_with_gemini(req, gemini_key, gemini_model)
        except UnrecognizedFoodException:
            raise
        except (HTTPException, httpx.HTTPError, ValueError, KeyError):
            pass

    if groq_key and not req.image_base64:
        try:
            return await _analyze_openai_compatible(
                req,
                "https://api.groq.com/openai/v1/chat/completions",
                groq_key,
                "openai/gpt-oss-120b",
            )
        except UnrecognizedFoodException:
            raise
        except (HTTPException, httpx.HTTPError, ValueError, KeyError):
            pass

    if openrouter_key:
        return await _analyze_openai_compatible(
            req,
            "https://openrouter.ai/api/v1/chat/completions",
            openrouter_key,
            "nvidia/nemotron-3.5-super-vl:free",
        )

    raise HTTPException(status_code=503, detail="No configured AI provider succeeded.")

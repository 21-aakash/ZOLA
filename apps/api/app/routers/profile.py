from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from ..db import UserProfile, get_db
from ..nutrition import ActivityLevel, GoalType, Sex
from ..supabase_client import AuthUser, get_current_user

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


def _serialize_profile(row: UserProfile) -> dict:
    return {
        "user_id": row.user_id,
        "full_name": row.full_name,
        "sex": row.sex,
        "age": row.age,
        "height_cm": row.height_cm,
        "weight_kg": row.weight_kg,
        "activity_level": row.activity_level,
        "goal": row.goal,
        "target_calories": row.target_calories,
        "target_carbs_g": row.target_carbs_g,
        "target_protein_g": row.target_protein_g,
        "target_fat_g": row.target_fat_g,
        "updated_at": row.updated_at.isoformat(),
    }


@router.get("/goals")
async def get_goals(
    user: AuthUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.get(UserProfile, user.id)
    return {"profile": _serialize_profile(row) if row else None}


@router.put("/goals")
async def upsert_goals(
    body: ProfileGoalsPayload,
    user: AuthUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.get(UserProfile, user.id)
    now = datetime.now(timezone.utc)
    if row is None:
        row = UserProfile(user_id=user.id, **body.model_dump(), updated_at=now)
        db.add(row)
    else:
        for k, v in body.model_dump().items():
            setattr(row, k, v)
        row.updated_at = now
    db.commit()
    db.refresh(row)
    return {"profile": _serialize_profile(row)}

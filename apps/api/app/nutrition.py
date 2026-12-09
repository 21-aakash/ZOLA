from typing import Literal
from pydantic import BaseModel, Field

Sex = Literal["male", "female"]
ActivityLevel = Literal["sedentary", "light", "moderate", "active", "very_active"]
GoalType = Literal["lose", "maintain", "gain"]

ACTIVITY_MULTIPLIERS: dict[ActivityLevel, float] = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9,
}

GOAL_CALORIE_OFFSET: dict[GoalType, int] = {
    "lose": -500,
    "maintain": 0,
    "gain": 300,
}


class BiometricsInput(BaseModel):
    sex: Sex
    age: int = Field(ge=13, le=120)
    height_cm: float = Field(gt=50, lt=300)
    weight_kg: float = Field(gt=20, lt=500)
    activity_level: ActivityLevel
    goal: GoalType


class DailyTargets(BaseModel):
    bmr: int
    tdee: int
    target_calories: int
    target_carbs_g: int
    target_protein_g: int
    target_fat_g: int


def calculate_bmr(sex: Sex, age: int, height_cm: float, weight_kg: float) -> int:
    """Mifflin-St Jeor BMR equation."""
    base = 10 * weight_kg + 6.25 * height_cm - 5 * age
    return round(base + 5 if sex == "male" else base - 161)


def calculate_daily_targets(data: BiometricsInput) -> DailyTargets:
    """Computes TDEE and 50/25/25 macro targets clamped to >= 1200 kcal."""
    bmr = calculate_bmr(data.sex, data.age, data.height_cm, data.weight_kg)
    tdee = round(bmr * ACTIVITY_MULTIPLIERS[data.activity_level])
    target_calories = max(1200, tdee + GOAL_CALORIE_OFFSET[data.goal])

    return DailyTargets(
        bmr=bmr,
        tdee=tdee,
        target_calories=target_calories,
        target_carbs_g=round((target_calories * 0.50) / 4),
        target_protein_g=round((target_calories * 0.25) / 4),
        target_fat_g=round((target_calories * 0.25) / 9),
    )

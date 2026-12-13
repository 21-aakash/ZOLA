import json
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from app.ai_client import (
    AnalyzeMealResponse,
    AnalyzedItem,
    MealTotals,
    UnrecognizedFoodException,
    parse_gemini_payload,
)
from app.config import get_settings
from app.db import init_db, normalize_database_url, reset_engine
from app.main import app
from app.nutrition import BiometricsInput, calculate_daily_targets
from app.supabase_client import AuthUser, SupabaseGateway, get_current_user, get_supabase

client = TestClient(app)


class FakeSupabaseStorage(SupabaseGateway):
    def __init__(self) -> None:
        pass

    async def upload_storage_object(
        self, bucket: str, object_path: str, content: bytes, content_type: str = "image/jpeg"
    ) -> str:
        return f"{bucket}/{object_path}"


def fake_user() -> AuthUser:
    return AuthUser(id="u1", email="aakash@example.com", full_name="Aakash", access_token="tok")


def test_normalize_database_url_maps_to_psycopg2():
    assert normalize_database_url("postgres://u:p@h:5432/db") == "postgresql+psycopg2://u:p@h:5432/db"
    assert normalize_database_url("postgresql://u:p@h:5432/db") == "postgresql+psycopg2://u:p@h:5432/db"
    assert normalize_database_url("postgresql+psycopg://u:p@h:5432/db") == "postgresql+psycopg2://u:p@h:5432/db"
    assert normalize_database_url("sqlite:///./test.db") == "sqlite:///./test.db"


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_health_db_returns_200_when_connected():
    resp = client.get("/api/health/db")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "db": "connected"}


def test_health_db_returns_503_and_lifespan_survives_bad_db(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "")
    get_settings.cache_clear()
    reset_engine()

    # init_db() inside lifespan must not raise when DB is unconfigured/unreachable
    init_db()
    resp = client.get("/api/health/db")
    assert resp.status_code == 503
    assert resp.json() == {"status": "error", "db": "unavailable"}

    # Restore valid test env for subsequent tests
    monkeypatch.delenv("DATABASE_URL", raising=False)
    get_settings.cache_clear()
    reset_engine()


def test_rate_limit_enforces_429_on_auth_login():
    for _ in range(5):
        resp = client.post(
            "/api/auth/login",
            json={"email": "a@example.com", "password": "password123"},
            headers={"X-Forwarded-For": "203.0.113.99"},
        )
        assert resp.status_code in (401, 503)

    limited = client.post(
        "/api/auth/login",
        json={"email": "a@example.com", "password": "password123"},
        headers={"X-Forwarded-For": "203.0.113.99"},
    )
    assert limited.status_code == 429


def test_requires_auth_for_protected_routes():
    resp = client.get("/api/profile/goals")
    assert resp.status_code == 401


def test_nutrition_mifflin_st_jeor():
    res = calculate_daily_targets(
        BiometricsInput(
            sex="male",
            age=25,
            height_cm=170,
            weight_kg=60,
            activity_level="moderate",
            goal="maintain",
        )
    )
    assert res.target_calories == 2390


def test_parse_gemini_payload_recomputes_totals():
    raw = json.dumps(
        {
            "recognized": True,
            "title": "Bread and eggs",
            "items": [
                {
                    "name": "Bread slices (4)",
                    "estimated_grams": 120,
                    "calories": 320,
                    "carbs_g": 60,
                    "protein_g": 10,
                    "fat_g": 4,
                },
                {
                    "name": "Eggs (2)",
                    "estimated_grams": 100,
                    "calories": 155,
                    "carbs_g": 1.1,
                    "protein_g": 12.6,
                    "fat_g": 10.6,
                },
            ],
            "nutrition_note": "Balanced energy and protein.",
            "confidence": "medium",
        }
    )
    parsed = parse_gemini_payload(raw)
    assert parsed.totals.calories == 475
    assert parsed.totals.estimated_grams == 220.0


def test_analyze_meal_returns_422_when_unrecognized():
    app.dependency_overrides[get_current_user] = fake_user
    with patch(
        "app.routers.meals.analyze_meal_with_fallback",
        new=AsyncMock(side_effect=UnrecognizedFoodException("No food found.")),
    ):
        resp = client.post(
            "/api/meals/analyze",
            json={"input_type": "photo", "image_base64": "abc"},
        )
    assert resp.status_code == 422
    assert resp.json()["error"] == "UNRECOGNIZED_FOOD"


def test_analyze_meal_success_with_mocked_gemini():
    app.dependency_overrides[get_current_user] = fake_user
    mocked = AnalyzeMealResponse(
        title="Eggs & Toast",
        items=[
            AnalyzedItem(
                name="Eggs (2)",
                estimated_grams=100,
                calories=155,
                carbs_g=1.1,
                protein_g=12.6,
                fat_g=10.6,
            )
        ],
        totals=MealTotals(
            estimated_grams=100,
            calories=155,
            carbs_g=1.1,
            protein_g=12.6,
            fat_g=10.6,
        ),
        nutrition_note="Protein-rich breakfast.",
        confidence="high",
    )
    with patch("app.routers.meals.analyze_meal_with_fallback", new=AsyncMock(return_value=mocked)):
        resp = client.post(
            "/api/meals/analyze",
            json={"input_type": "text", "text": "2 eggs"},
        )
    assert resp.status_code == 200
    assert resp.json()["title"] == "Eggs & Toast"
    assert resp.json()["totals"]["calories"] == 155


def test_profile_goals_orm_crud():
    app.dependency_overrides[get_current_user] = fake_user

    empty_resp = client.get("/api/profile/goals")
    assert empty_resp.status_code == 200
    assert empty_resp.json()["profile"] is None

    put_resp = client.put(
        "/api/profile/goals",
        json={
            "full_name": "Aakash",
            "sex": "male",
            "age": 25,
            "height_cm": 170,
            "weight_kg": 60,
            "activity_level": "moderate",
            "goal": "maintain",
            "target_calories": 2390,
            "target_carbs_g": 299,
            "target_protein_g": 149,
            "target_fat_g": 66,
        },
    )
    assert put_resp.status_code == 200
    assert put_resp.json()["profile"]["target_calories"] == 2390

    get_resp = client.get("/api/profile/goals")
    assert get_resp.status_code == 200
    assert get_resp.json()["profile"]["full_name"] == "Aakash"


def test_meal_orm_crud_photo_and_history():
    app.dependency_overrides[get_current_user] = fake_user
    app.dependency_overrides[get_supabase] = lambda: FakeSupabaseStorage()

    create_resp = client.post(
        "/api/meals",
        json={
            "log_date": "2026-12-08",
            "input_type": "text",
            "raw_text": "2 banana",
            "title": "Bananas (2)",
            "items": [
                {
                    "name": "Banana",
                    "estimated_grams": 220,
                    "calories": 210,
                    "carbs_g": 54,
                    "protein_g": 3,
                    "fat_g": 1,
                }
            ],
        },
    )
    assert create_resp.status_code == 201
    meal_id = create_resp.json()["meal"]["id"]
    assert create_resp.json()["meal"]["total_calories"] == 210

    list_resp = client.get("/api/meals?date=2026-12-08")
    assert list_resp.status_code == 200
    assert len(list_resp.json()["meals"]) == 1

    hist_resp = client.get("/api/meals/history-dates?month=2026-12")
    assert hist_resp.status_code == 200
    assert hist_resp.json()["dates"] == ["2026-12-08"]

    patch_resp = client.patch(
        f"/api/meals/{meal_id}",
        json={
            "title": "Updated Bananas",
            "log_date": "2026-12-09",
            "items": [
                {
                    "name": "Banana",
                    "estimated_grams": 120,
                    "calories": 105,
                    "carbs_g": 27,
                    "protein_g": 1.3,
                    "fat_g": 0.4,
                }
            ],
        },
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["meal"]["total_calories"] == 105

    photo_resp = client.post(
        "/api/meals",
        json={
            "log_date": "2026-12-09",
            "input_type": "photo",
            "image_base64": "data:image/jpeg;base64,/9j/4AAQ",
            "mime_type": "image/jpeg",
            "title": "Veggie burger",
            "items": [
                {
                    "name": "Veggie burger",
                    "estimated_grams": 250,
                    "calories": 350,
                    "carbs_g": 40,
                    "protein_g": 15,
                    "fat_g": 15,
                }
            ],
        },
    )
    assert photo_resp.status_code == 201
    assert photo_resp.json()["meal"]["image_url"].startswith("meal-photos/u1/")

    del_resp = client.delete(f"/api/meals/{meal_id}")
    assert del_resp.status_code == 204

import json
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from app.ai_client import UnrecognizedFoodException, parse_gemini_payload
from app.main import app
from app.nutrition import BiometricsInput, calculate_daily_targets
from app.supabase_client import AuthUser, SupabaseGateway, get_current_user, get_supabase

client = TestClient(app)


class FakeSupabase(SupabaseGateway):
    def __init__(self) -> None:
        pass

    async def rest_get(self, path: str, params=None):
        if path == "user_profiles":
            return [{"user_id": "u1", "full_name": "Aakash", "target_calories": 2392}]
        if path == "meals":
            if params and "select" in params and params["select"] == "log_date":
                return [{"log_date": "2026-12-08"}]
            return [
                {
                    "id": "m1",
                    "user_id": "u1",
                    "log_date": "2026-12-08",
                    "title": "Bananas (2)",
                    "total_calories": 210,
                    "meal_items": [],
                }
            ]
        return []

    async def rest_post(self, path: str, payload, prefer="return=representation"):
        if path == "meals":
            return [{**payload, "id": "m_new"}]
        if path == "meal_items":
            return [{**row, "id": f"item_{idx}"} for idx, row in enumerate(payload)]
        if path == "user_profiles":
            return [payload]
        return []

    async def rest_patch(self, path: str, params, payload):
        return [{**payload, "id": "m1"}]

    async def rest_delete(self, path: str, params):
        return None

    async def upload_storage_object(self, bucket: str, object_path: str, content: bytes, content_type: str = "image/jpeg"):
        return f"{bucket}/{object_path}"


def fake_user() -> AuthUser:
    return AuthUser(id="u1", email="aakash@example.com", full_name="Aakash", access_token="tok")


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_health_db_returns_503_when_unconfigured():
    resp = client.get("/api/health/db")
    assert resp.status_code == 503
    assert resp.json() == {"status": "error", "db": "unavailable"}


def test_health_db_returns_200_when_connected():
    app.dependency_overrides[get_supabase] = lambda: FakeSupabase()
    resp = client.get("/api/health/db")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "db": "connected"}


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
    app.dependency_overrides.clear()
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
    app.dependency_overrides.clear()
    assert resp.status_code == 422
    assert resp.json()["error"] == "UNRECOGNIZED_FOOD"


def test_meal_crud_and_history_endpoints():
    app.dependency_overrides[get_current_user] = fake_user
    app.dependency_overrides[get_supabase] = lambda: FakeSupabase()

    list_resp = client.get("/api/meals?date=2026-12-08")
    assert list_resp.status_code == 200
    assert list_resp.json()["meals"][0]["title"] == "Bananas (2)"

    hist_resp = client.get("/api/meals/history-dates?month=2026-12")
    assert hist_resp.status_code == 200
    assert hist_resp.json()["dates"] == ["2026-12-08"]

    create_resp = client.post(
        "/api/meals",
        json={
            "log_date": "2026-12-08",
            "input_type": "text",
            "raw_text": "2 banana",
            "title": "Bananas",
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
    assert create_resp.json()["meal"]["total_calories"] == 210

    del_resp = client.delete("/api/meals/m1")
    assert del_resp.status_code == 204

    photo_resp = client.post(
        "/api/meals",
        json={
            "log_date": "2026-12-08",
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


def test_profile_goals_get_and_put():
    app.dependency_overrides[get_current_user] = fake_user
    app.dependency_overrides[get_supabase] = lambda: FakeSupabase()

    get_resp = client.get("/api/profile/goals")
    assert get_resp.status_code == 200
    assert get_resp.json()["profile"]["target_calories"] == 2392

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


def test_analyze_meal_success_with_mocked_gemini():
    from app.ai_client import AnalyzeMealResponse, AnalyzedItem, MealTotals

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


def test_update_meal_endpoint():
    app.dependency_overrides[get_current_user] = fake_user
    app.dependency_overrides[get_supabase] = lambda: FakeSupabase()

    resp = client.patch(
        "/api/meals/m1",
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
    assert resp.status_code == 200
    assert resp.json()["meal"]["total_calories"] == 105

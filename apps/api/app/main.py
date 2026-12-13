import logging
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from .config import get_settings
from .rate_limit import limiter
from .routers import auth, meals, profile
from .supabase_client import SupabaseGateway, get_supabase

logger = logging.getLogger("zola.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    if not settings.supabase_url:
        logger.warning("SUPABASE_URL not set; /api/health/db will report 503 until configured.")
    yield


app = FastAPI(
    title="ZOLA API",
    version="0.2.0",
    description="Backend API for ZOLA AI Calorie & Macro Tracker",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(meals.router)


@app.get("/api/health")
@limiter.exempt
async def health():
    return {"status": "ok"}


@app.get("/api/health/db")
@limiter.exempt
async def health_db(supabase: SupabaseGateway = Depends(get_supabase)):
    try:
        await supabase.rest_get(
            "user_profiles",
            params={"select": "user_id", "limit": "1"},
        )
        return {"status": "ok", "db": "connected"}
    except Exception as exc:
        logger.error("Database health check failed: %s", exc)
        return JSONResponse(
            status_code=503,
            content={"status": "error", "db": "unavailable"},
        )

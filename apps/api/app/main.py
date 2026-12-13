import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from .config import get_settings
from .db import check_db_connection, init_db
from .rate_limit import limiter
from .routers import auth, meals, profile

logger = logging.getLogger("zola.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="ZOLA API",
    version="0.3.0",
    description="Backend API for ZOLA AI Tracker",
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
async def health_db():
    try:
        if check_db_connection():
            return {"status": "ok", "db": "connected"}
        return JSONResponse(status_code=503, content={"status": "error", "db": "unavailable"})
    except Exception as exc:
        logger.error("Database health check failed: %s", exc)
        return JSONResponse(status_code=503, content={"status": "error", "db": "unavailable"})

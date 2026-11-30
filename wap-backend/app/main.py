"""FastAPI application entry point."""

import logging
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.auth import require_caller
from app.config import settings
from app.routers import profiles, search, swaps, swap_requests, messages, moderation, points, skills, reviews, notifications

logger = logging.getLogger(__name__)


# ── Lifespan ──────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle hooks: startup and shutdown."""
    # Postgres
    try:
        from app.database import get_db
        get_db().ping()
        logger.info("Database connected")
    except Exception as exc:
        logger.warning("Database not configured (non-fatal): %s", exc)

    # Embedding model warm-up
    try:
        from app.embeddings import get_embedding_service
        get_embedding_service().encode("warmup")
        logger.info("Embedding model ready")
    except Exception as exc:
        logger.warning("Embedding service unavailable (non-fatal): %s", exc)

    yield
    # Shutdown — nothing to clean up for now


# ── App ───────────────────────────────────────────────────────────────────────

app = FastAPI(
    title=settings.app_name,
    description="Skill-for-skill exchange platform",
    version="0.5.0",
    lifespan=lifespan,
    dependencies=[Depends(require_caller)],
)

# CORS — restrict to known origins in production
_CORS_ORIGINS = settings.cors_origin_list

app.add_middleware(
    CORSMiddleware,
    allow_origins=_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Global exception handler (ensures CORS headers on 500s) ──────────────────
@app.exception_handler(Exception)
async def _unhandled_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin", "")
    headers = {}
    if origin in _CORS_ORIGINS:
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
    logger.error("Unhandled exception: %s", exc, exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)},
        headers=headers,
    )

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(profiles.router)
app.include_router(search.router)
app.include_router(swaps.router)
app.include_router(swap_requests.router)
app.include_router(points.router)
# TODO: swap_completion, portfolio routers still reference firebase_db — port them to app.database
# app.include_router(swap_completion.router)
app.include_router(reviews.router)
# app.include_router(portfolio.router)
app.include_router(messages.router)
app.include_router(moderation.router)
app.include_router(skills.router)
app.include_router(notifications.router)


# ── Health check ──────────────────────────────────────────────────────────────

@app.get("/healthz", tags=["ops"])
def health_check():
    """Health check endpoint with service status."""
    from app.cache import get_cache_service

    cache = get_cache_service()

    db_status = "not configured"
    try:
        from app.database import get_db
        get_db().ping()
        db_status = "connected"
    except Exception:
        pass

    return {
        "status": "healthy",
        "version": "0.5.0",
        "services": {
            "database": db_status,
            "storage": "configured" if settings.supabase_service_role_key else "not configured",
            "email": "configured" if settings.resend_api_key else "not configured",
            "redis": "connected" if cache.enabled else "disabled",
        },
    }


@app.get("/", tags=["ops"])
def root():
    """Root endpoint."""
    return {
        "message": "Welcome to $wap — Skill-for-skill exchange platform",
        "version": "0.5.0",
        "database": "Postgres (Supabase)",
        "vector_db": "pgvector",
        "embeddings": settings.embedding_model,
        "auth": "Supabase Auth",
        "docs": "/docs",
        "health": "/healthz",
    }

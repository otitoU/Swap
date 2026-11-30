"""Configuration management."""

from typing import List, Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings."""

    # ── Supabase (auth, storage) ──────────────────────────────────────────────
    supabase_url: str = ""
    supabase_service_role_key: Optional[str] = None
    supabase_jwt_secret: Optional[str] = None  # only for legacy HS256 projects
    supabase_jwt_audience: str = "authenticated"
    storage_bucket: str = "uploads"

    # ── Auth enforcement ──────────────────────────────────────────────────────
    auth_enabled: bool = True
    admin_uids: str = ""  # comma-separated Supabase user ids
    public_paths: List[str] = ["/", "/healthz", "/docs", "/openapi.json", "/redoc"]

    # ── Postgres (Supabase) ───────────────────────────────────────────────────
    database_url: Optional[str] = None
    database_pool_size: int = 5

    # ── Embeddings (local, free) ──────────────────────────────────────────────
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    embedding_cache_dir: Optional[str] = None
    vector_dim: int = 384

    # ── Redis Cache (optional — app runs fine without it) ─────────────────────
    redis_enabled: bool = False
    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_ttl: int = 3600

    # ── Email (Resend) ────────────────────────────────────────────────────────
    resend_api_key: Optional[str] = None
    email_from: str = "$wap <onboarding@resend.dev>"
    email_enabled: bool = True
    app_url: str = "http://localhost:3000"

    # ── CORS ──────────────────────────────────────────────────────────────────
    cors_origins: str = "http://localhost:3000"  # comma-separated

    # ── App ───────────────────────────────────────────────────────────────────
    app_name: str = "$wap"
    debug: bool = False

    class Config:
        env_file = ".env"
        case_sensitive = False
        extra = "ignore"  # Silently drop unknown env vars (e.g., legacy fields in .env)


    @property
    def admin_uid_list(self) -> List[str]:
        return [u.strip() for u in self.admin_uids.split(",") if u.strip()]

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()


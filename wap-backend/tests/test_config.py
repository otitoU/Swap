"""Tests for app configuration / settings."""
import os

from app.config import Settings


def _fresh_settings(**overrides):
    """Create a fresh Settings instance (ignores the cached singleton)."""
    return Settings(**overrides)


def test_default_jwt_audience():
    s = _fresh_settings()
    assert s.supabase_jwt_audience == "authenticated"


def test_default_embedding_model():
    s = _fresh_settings()
    assert s.embedding_model == "sentence-transformers/all-MiniLM-L6-v2"


def test_vector_dim():
    s = _fresh_settings()
    assert s.vector_dim == 384


def test_redis_defaults():
    s = _fresh_settings()
    assert s.redis_ttl == 3600
    assert s.redis_port == 6379


def test_app_name():
    s = _fresh_settings()
    assert s.app_name == "$wap"


def test_email_enabled_default():
    s = _fresh_settings()
    # EMAIL_ENABLED=false is set in conftest module-level
    assert s.email_enabled is False


def test_redis_disabled_in_tests():
    s = _fresh_settings()
    assert s.redis_enabled is False


def test_supabase_settings_from_env():
    s = _fresh_settings()
    assert s.supabase_url == "https://test.supabase.co"
    assert s.supabase_jwt_secret


def test_database_url_unset_in_tests():
    s = _fresh_settings()
    assert s.database_url is None


def test_debug_true_in_tests():
    s = _fresh_settings()
    assert s.debug is True


def test_admin_uid_list_parses_csv():
    s = _fresh_settings(admin_uids=" a, b ,,c")
    assert s.admin_uid_list == ["a", "b", "c"]


def test_cors_origin_list_parses_csv():
    s = _fresh_settings(cors_origins="https://swap.pages.dev, http://localhost:3000")
    assert s.cors_origin_list == ["https://swap.pages.dev", "http://localhost:3000"]


def test_app_url_default():
    s = _fresh_settings()
    assert isinstance(s.app_url, str)


def test_resend_not_configured_by_default():
    s = _fresh_settings()
    assert s.resend_api_key is None

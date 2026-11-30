"""Tests for Supabase JWT validation and caller checks (app/auth.py).

Tokens are signed locally with the HS256 test secret from conftest, so these run offline.
"""
from __future__ import annotations

import time
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from jose import jwt

from app.config import settings

SECRET = settings.supabase_jwt_secret


def _token(sub: str = "user-a", **overrides) -> str:
    claims = {
        "sub": sub,
        "aud": "authenticated",
        "exp": int(time.time()) + 3600,
        "email": f"{sub}@example.com",
        **overrides,
    }
    return jwt.encode(claims, SECRET, algorithm="HS256")


def _auth(sub: str = "user-a") -> dict:
    return {"Authorization": f"Bearer {_token(sub)}"}


# ── decode_token ──────────────────────────────────────────────────────────────

class TestDecodeToken:
    def test_valid_hs256_token(self):
        from app.auth import decode_token
        assert decode_token(_token("abc"))["sub"] == "abc"

    def test_expired_token_rejected(self):
        from app.auth import decode_token
        with pytest.raises(HTTPException) as exc:
            decode_token(_token(exp=int(time.time()) - 10))
        assert exc.value.status_code == 401

    def test_wrong_audience_rejected(self):
        from app.auth import decode_token
        with pytest.raises(HTTPException):
            decode_token(_token(aud="anon"))

    def test_wrong_secret_rejected(self):
        from app.auth import decode_token
        bad = jwt.encode({"sub": "x", "aud": "authenticated"}, "other-secret", algorithm="HS256")
        with pytest.raises(HTTPException):
            decode_token(bad)

    def test_garbage_rejected(self):
        from app.auth import decode_token
        with pytest.raises(HTTPException):
            decode_token("not-a-jwt")

    def test_unsupported_alg_rejected(self):
        from app.auth import decode_token
        with patch("app.auth.jwt.get_unverified_header", return_value={"alg": "none"}):
            with pytest.raises(HTTPException) as exc:
                decode_token("x.y.z")
        assert "Unsupported" in exc.value.detail

    def test_asymmetric_token_missing_kid(self):
        from app.auth import decode_token
        with patch("app.auth.jwt.get_unverified_header", return_value={"alg": "ES256"}):
            with pytest.raises(HTTPException) as exc:
                decode_token("x.y.z")
        assert "kid" in exc.value.detail

    def test_jwks_url_uses_supabase_url(self):
        from app.auth import _jwks_url
        assert _jwks_url() == "https://test.supabase.co/auth/v1/.well-known/jwks.json"

    def test_unknown_kid_refreshes_then_fails(self):
        from app import auth
        with patch.object(auth, "_get_jwks", return_value={}) as get_jwks:
            with pytest.raises(HTTPException):
                auth._get_public_key("missing")
        assert get_jwks.call_count == 2


# ── require_caller (app-wide dependency) ──────────────────────────────────────

@pytest.fixture
def auth_client(client):
    """Same mocked client as router tests, but with auth enforcement on."""
    with patch.object(settings, "auth_enabled", True), patch.object(settings, "admin_uids", "admin-1"):
        yield client


class TestRequireCaller:
    def test_public_paths_need_no_token(self, auth_client):
        assert auth_client.get("/healthz").status_code == 200
        assert auth_client.get("/").status_code == 200

    def test_missing_token_is_401(self, auth_client):
        assert auth_client.get("/notifications", params={"uid": "user-a"}).status_code == 401

    def test_query_uid_must_match_caller(self, auth_client):
        r = auth_client.get("/conversations", params={"uid": "user-b"}, headers=_auth("user-a"))
        assert r.status_code == 403

    def test_query_uid_matching_caller_passes(self, auth_client):
        r = auth_client.get("/conversations", params={"uid": "user-a"}, headers=_auth("user-a"))
        assert r.status_code == 200

    def test_requester_uid_must_match_caller(self, auth_client):
        r = auth_client.post(
            "/swap-requests",
            params={"requester_uid": "user-b"},
            json={"recipient_uid": "user-c"},
            headers=_auth("user-a"),
        )
        assert r.status_code == 403

    def test_can_read_someone_elses_profile(self, auth_client, store):
        store.create_profile("user-b", {"email": "b@example.com"})
        r = auth_client.get("/profiles/user-b", headers=_auth("user-a"))
        assert r.status_code == 200

    def test_cannot_edit_someone_elses_profile(self, auth_client):
        r = auth_client.patch("/profiles/user-b", json={"bio": "hi"}, headers=_auth("user-a"))
        assert r.status_code == 403

    def test_cannot_delete_someone_elses_profile(self, auth_client):
        assert auth_client.delete("/profiles/user-b", headers=_auth("user-a")).status_code == 403

    def test_body_uid_must_match_caller(self, auth_client):
        r = auth_client.post(
            "/profiles/upsert",
            json={"uid": "user-b", "email": "b@example.com"},
            headers=_auth("user-a"),
        )
        assert r.status_code == 403

    def test_skill_read_allows_poster_uid(self, auth_client):
        with patch("app.routers.skills.get_db", return_value=MagicMock(get_skill=lambda *a: None)):
            r = auth_client.get("/skills/s1", params={"uid": "poster"}, headers=_auth("user-a"))
        assert r.status_code == 404  # got past the caller check

    def test_skill_delete_requires_poster_to_be_caller(self, auth_client):
        r = auth_client.delete("/skills/s1", params={"uid": "poster"}, headers=_auth("user-a"))
        assert r.status_code == 403

    def test_admin_route_requires_admin(self, auth_client):
        r = auth_client.post("/profiles/admin/grant-credits", headers=_auth("user-a"))
        assert r.status_code == 403

    def test_admin_route_allows_admin(self, auth_client):
        with patch("app.routers.profiles.get_db", return_value=MagicMock(list_profiles=lambda limit: [])):
            r = auth_client.post("/profiles/admin/grant-credits", headers=_auth("admin-1"))
        assert r.status_code == 200

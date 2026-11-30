"""Supabase Auth JWT validation and caller checks.

Supabase signs access tokens either with asymmetric keys published at
`{SUPABASE_URL}/auth/v1/.well-known/jwks.json` (ES256/RS256, the default for new
projects) or with the legacy shared JWT secret (HS256). Both are supported.
The user's id is the token's `sub` claim.

Usage in a FastAPI route:
    from app.auth import get_current_user

    @router.get("/me")
    def me(user: dict = Depends(get_current_user)):
        return user
"""

from __future__ import annotations

import json
import time
from typing import Any, Dict, Optional

import httpx
from fastapi import Header, HTTPException, Request, status
from jose import JWTError, jwk, jwt

from app.config import settings

# ── JWKS ──────────────────────────────────────────────────────────────────────


def _jwks_url() -> str:
    return f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"


_jwks_cache: Dict[str, Any] = {}
_jwks_fetched_at: float = 0.0
_JWKS_TTL = 3600  # seconds


def _get_jwks() -> Dict[str, Any]:
    global _jwks_cache, _jwks_fetched_at
    if time.time() - _jwks_fetched_at > _JWKS_TTL:
        resp = httpx.get(_jwks_url(), timeout=10)
        resp.raise_for_status()
        _jwks_cache = {k["kid"]: k for k in resp.json().get("keys", [])}
        _jwks_fetched_at = time.time()
    return _jwks_cache


def _get_public_key(kid: str):
    keys = _get_jwks()
    if kid not in keys:
        # Force refresh — new signing key
        global _jwks_fetched_at
        _jwks_fetched_at = 0.0
        keys = _get_jwks()
    if kid not in keys:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Unknown signing key id: {kid}",
        )
    return jwk.construct(keys[kid])


# ── Token validation ──────────────────────────────────────────────────────────


def decode_token(token: str) -> Dict[str, Any]:
    """Decode and validate a Supabase access token. Raises HTTPException on failure."""
    try:
        header = jwt.get_unverified_header(token)
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token header: {exc}",
        )

    alg = header.get("alg")
    if alg == "HS256":
        if not settings.supabase_jwt_secret:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="HS256 tokens are not accepted (SUPABASE_JWT_SECRET not set)",
            )
        key: Any = settings.supabase_jwt_secret
    elif alg in ("ES256", "RS256"):
        kid = header.get("kid")
        if not kid:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token header missing 'kid'",
            )
        key = _get_public_key(kid)
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Unsupported token algorithm: {alg}",
        )

    try:
        payload = jwt.decode(
            token,
            key,
            algorithms=[alg],
            audience=settings.supabase_jwt_audience,
            options={"verify_exp": True},
        )
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token validation failed: {exc}",
        )

    if not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing 'sub'",
        )
    return payload


def _token_from_header(authorization: Optional[str]) -> str:
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header must be 'Bearer <token>'",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return token


# ── FastAPI dependencies ──────────────────────────────────────────────────────


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """FastAPI dependency that extracts and validates the Bearer token.

    Returns the decoded JWT payload (includes 'sub', 'email', etc.).
    Raises HTTP 401 if the header is missing or the token is invalid.
    """
    return decode_token(_token_from_header(authorization))


async def get_current_user_optional(
    authorization: Optional[str] = Header(default=None),
) -> Optional[Dict[str, Any]]:
    """Same as get_current_user but returns None instead of raising 401."""
    if not authorization:
        return None
    try:
        return await get_current_user(authorization)
    except HTTPException:
        return None


# Query/body fields that name the caller. If present they must match the token.
_CALLER_FIELDS = ("uid", "requester_uid")

# Routes where a `uid` query param names someone else (the skill's poster).
_READ_OTHERS_UID = {("GET", "/skills/{skill_id}")}


def _forbidden(detail: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=detail)


async def require_caller(request: Request) -> Optional[Dict[str, Any]]:
    """App-wide dependency: authenticate the caller and stop them acting as anyone else.

    The routers take the acting user's uid from the query string, path or body.
    This checks every such uid against the token so routers stay unchanged:
      - query `uid` / `requester_uid` must be the caller (except read routes in _READ_OTHERS_UID)
      - path `uid` must be the caller on writes (GET /profiles/{uid} stays readable)
      - a JSON body `uid` must be the caller on writes
      - `/admin/` routes need the caller in ADMIN_UIDS
    """
    if not settings.auth_enabled:
        return None

    route = request.scope.get("route")
    path = getattr(route, "path", request.url.path)
    if path in settings.public_paths:
        return None

    user = decode_token(_token_from_header(request.headers.get("authorization")))
    caller = user["sub"]
    method = request.method

    if "/admin/" in path and caller not in settings.admin_uid_list:
        raise _forbidden("Admin access required")

    if (method, path) not in _READ_OTHERS_UID:
        for field in _CALLER_FIELDS:
            value = request.query_params.get(field)
            if value is not None and value != caller:
                raise _forbidden(f"'{field}' does not match the signed-in user")

    if method != "GET":
        path_uid = request.path_params.get("uid")
        if path_uid is not None and path_uid != caller:
            raise _forbidden("You can only change your own account")

        if request.headers.get("content-type", "").startswith("application/json"):
            try:
                body = json.loads(await request.body() or b"{}")
            except ValueError:
                body = None
            if isinstance(body, dict) and "uid" in body and body["uid"] != caller:
                raise _forbidden("'uid' does not match the signed-in user")

    request.state.user = user
    return user

from dataclasses import dataclass
import time
from typing import Any

from fastapi import HTTPException, Request
import httpx
import jwt

from .config import is_test_auth_enabled, supabase_url


@dataclass(frozen=True)
class AuthenticatedUser:
    sub: str
    email: str
    full_name: str | None
    display_name: str


_JWKS_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
_JWKS_TTL_SECONDS = 300.0


def clear_jwks_cache() -> None:
    _JWKS_CACHE.clear()


def _extract_bearer_token(request: Request) -> str:
    header = request.headers.get("Authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(status_code=401, detail="Authentication required")
    return token.strip()


def _user_from_claims(claims: dict[str, Any]) -> AuthenticatedUser:
    sub = str(claims.get("sub") or "").strip()
    email = str(claims.get("email") or "").strip()
    metadata = claims.get("user_metadata")
    raw_full_name = metadata.get("full_name") if isinstance(metadata, dict) else None
    full_name = (
        raw_full_name.strip()
        if isinstance(raw_full_name, str) and raw_full_name.strip()
        else None
    )
    display_name = full_name or email
    if not sub or not display_name:
        raise HTTPException(status_code=401, detail="Invalid authentication token")
    return AuthenticatedUser(
        sub=sub,
        email=email,
        full_name=full_name,
        display_name=display_name[:320],
    )


def _decode_test_token(token: str) -> AuthenticatedUser:
    if not token.startswith("test-user:"):
        raise HTTPException(status_code=401, detail="Invalid authentication token")
    payload = token[len("test-user:") :]
    email, _, full_name = payload.partition("|")
    email = email.strip()
    full_name_clean = full_name.strip() or None
    if not email:
        raise HTTPException(status_code=401, detail="Invalid authentication token")
    return AuthenticatedUser(
        sub=f"test-{email}",
        email=email,
        full_name=full_name_clean,
        display_name=(full_name_clean or email)[:320],
    )


def _fetch_jwks(base_url: str) -> dict[str, Any]:
    jwks_url = f"{base_url}/auth/v1/.well-known/jwks.json"
    try:
        response = httpx.get(jwks_url, timeout=5.0)
        response.raise_for_status()
        data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=401, detail="Unable to verify authentication token"
        ) from exc
    if not isinstance(data, dict) or not isinstance(data.get("keys"), list):
        raise HTTPException(status_code=401, detail="Invalid JWKS response")
    _JWKS_CACHE[base_url] = (time.monotonic(), data)
    return data


def _get_jwk_for_kid(base_url: str, kid: str | None) -> dict[str, Any]:
    cached = _JWKS_CACHE.get(base_url)
    now = time.monotonic()
    jwks = (
        cached[1]
        if cached is not None and (now - cached[0]) < _JWKS_TTL_SECONDS
        else _fetch_jwks(base_url)
    )
    keys = jwks.get("keys", [])
    match = next((k for k in keys if kid is None or k.get("kid") == kid), None)
    if match is None and cached is not None:
        jwks = _fetch_jwks(base_url)
        keys = jwks.get("keys", [])
        match = next((k for k in keys if kid is None or k.get("kid") == kid), None)
    if match is None:
        raise HTTPException(status_code=401, detail="Unknown token signing key")
    return match


def verify_supabase_token(token: str) -> AuthenticatedUser:
    if is_test_auth_enabled() and token.startswith("test-user:"):
        return _decode_test_token(token)

    base_url = supabase_url()
    if not base_url:
        raise HTTPException(status_code=401, detail="Authentication is not configured")

    try:
        header = jwt.get_unverified_header(token)
        jwk_data = _get_jwk_for_kid(base_url, header.get("kid"))
        signing_key = jwt.PyJWK.from_dict(jwk_data).key
        claims = jwt.decode(
            token,
            signing_key,
            algorithms=["RS256", "ES256", "EdDSA"],
            audience="authenticated",
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=401, detail="Invalid or expired authentication token"
        ) from exc

    return _user_from_claims(claims)


def require_current_user(request: Request) -> AuthenticatedUser:
    token = _extract_bearer_token(request)
    return verify_supabase_token(token)

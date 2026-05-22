from __future__ import annotations

from functools import lru_cache
from typing import Any
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError, PyJWKClient, PyJWKClientError
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings


security = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    user_id: UUID
    email: str | None = None
    role: str = "authenticated"
    claims: dict[str, Any] = Field(default_factory=dict)


class JWTVerificationError(ValueError):
    """Raised when a Supabase access token cannot be verified."""


class SupabaseJWTVerifier:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._jwks_client = (
            PyJWKClient(settings.supabase_jwks_url, cache_keys=True)
            if settings.supabase_jwks_url
            else None
        )

    def verify(self, token: str) -> AuthenticatedUser:
        try:
            unverified_header = jwt.get_unverified_header(token)
            algorithm = unverified_header.get("alg")
            if not algorithm:
                raise JWTVerificationError("JWT algorithm is missing.")

            key: Any
            if algorithm.startswith("HS") and self._settings.supabase_jwt_secret:
                key = self._settings.supabase_jwt_secret
            else:
                if self._jwks_client is None:
                    raise JWTVerificationError("Supabase JWKS URL is not configured.")
                key = self._jwks_client.get_signing_key_from_jwt(token).key

            decode_options = {
                "require": ["exp", "sub"],
                "verify_aud": bool(self._settings.supabase_jwt_audience),
                "verify_iss": bool(self._settings.jwt_issuer),
            }
            payload = jwt.decode(
                token,
                key=key,
                algorithms=[algorithm],
                audience=self._settings.supabase_jwt_audience or None,
                issuer=self._settings.jwt_issuer,
                options=decode_options,
            )
        except (InvalidTokenError, PyJWKClientError, JWTVerificationError) as exc:
            raise JWTVerificationError("Invalid Supabase access token.") from exc

        raw_user_id = payload.get("sub") or payload.get("user_id")
        if not raw_user_id:
            raise JWTVerificationError("Supabase access token does not include a user id.")

        try:
            user_id = UUID(str(raw_user_id))
        except ValueError as exc:
            raise JWTVerificationError("Supabase user id claim is not a valid UUID.") from exc

        role = str(payload.get("role") or "")
        if role != "authenticated":
            raise JWTVerificationError("Supabase access token role is not authenticated.")

        return AuthenticatedUser(
            user_id=user_id,
            email=payload.get("email"),
            role=role,
            claims=payload,
        )


@lru_cache(maxsize=1)
def get_jwt_verifier() -> SupabaseJWTVerifier:
    return SupabaseJWTVerifier(get_settings())


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    verifier: SupabaseJWTVerifier = Depends(get_jwt_verifier),
) -> AuthenticatedUser:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        return verifier.verify(credentials.credentials)
    except JWTVerificationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


def get_admin_user(current_user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    app_metadata = current_user.claims.get("app_metadata") or {}
    user_metadata = current_user.claims.get("user_metadata") or {}
    roles = {
        str(current_user.claims.get("role") or ""),
        str(app_metadata.get("role") or ""),
        str(user_metadata.get("role") or ""),
    }
    if "admin" not in roles and "service_role" not in roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required.")
    return current_user

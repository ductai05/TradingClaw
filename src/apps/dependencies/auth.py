"""Supabase JWT verification — extracts user_id from the ``sub`` claim."""

from __future__ import annotations

import logging
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from src.apps.core.config import Settings, get_settings

logger = logging.getLogger(__name__)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token", auto_error=True)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    settings: Settings = Depends(get_settings),
) -> UUID:
    """Verify a Supabase JWT and return the ``user_id`` (``sub`` claim).

    Uses HS256 with ``SUPABASE_JWT_SECRET`` when set, otherwise falls back
    to RS256 via JWKS (not implemented in Phase 1 — HS256 only for now).
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not token:
        raise credentials_exception

    try:
        secret = settings.SUPABASE_JWT_SECRET
        if not secret:
            # Phase 1: require SUPABASE_JWT_SECRET for local dev
            raise credentials_exception

        issuer = settings.SUPABASE_JWT_ISSUER or (
            f"{settings.SUPABASE_URL}/auth/v1" if settings.SUPABASE_URL else None
        )

        payload = jwt.decode(
            token,
            secret,
            algorithms=["HS256"],
            audience=settings.SUPABASE_JWT_AUDIENCE,
            issuer=issuer,
            options={
                "require": ["sub", "exp"],
                "verify_iss": bool(issuer),
            },
        )

        sub: str | None = payload.get("sub")
        if sub is None:
            raise credentials_exception

        return UUID(sub)

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except (jwt.InvalidTokenError, ValueError) as exc:
        logger.debug("JWT validation failed: %s", exc)
        raise credentials_exception

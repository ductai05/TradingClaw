"""Supabase JWT verification — extracts user_id from the ``sub`` claim."""

from __future__ import annotations

import logging
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from src.apps.core.config import Settings, get_settings

logger = logging.getLogger(__name__)

security_scheme = HTTPBearer(auto_error=True)


async def get_current_user(
    request: Request,
    token_credentials: HTTPAuthorizationCredentials = Depends(security_scheme),
    settings: Settings = Depends(get_settings),
) -> UUID:
    token = token_credentials.credentials
    """Verify a Supabase JWT and return the user_id from the sub claim.

    Supports:
        - HS256 via SUPABASE_JWT_SECRET for local/unit tests.
        - ES256/RS256 via Supabase JWKS for hosted Supabase tokens.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not token:
        raise credentials_exception

    try:
        header = jwt.get_unverified_header(token)
        alg = header.get("alg", "HS256")
    except Exception as exc:
        logger.debug("Failed to parse JWT header: %s", exc)
        raise credentials_exception

    try:
        issuer = settings.SUPABASE_JWT_ISSUER or (
            f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1" if settings.SUPABASE_URL else None
        )

        if alg in ("RS256", "ES256"):
            if not settings.SUPABASE_URL:
                logger.warning("SUPABASE_URL is missing, cannot resolve JWKS for %s", alg)
                raise credentials_exception
            from jwt import PyJWKClient
            jwks_url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"
            jwk_client = PyJWKClient(jwks_url)
            signing_key = jwk_client.get_signing_key_from_jwt(token)
            secret = signing_key.key
            algorithms = [alg]
        else:
            secret_str = settings.SUPABASE_JWT_SECRET
            if not secret_str:
                raise credentials_exception
            
            # Try both the plain text string and its base64-decoded bytes
            secrets_to_try = [secret_str]
            import base64
            try:
                missing_padding = len(secret_str) % 4
                padded_str = secret_str
                if missing_padding:
                    padded_str += '=' * (4 - missing_padding)
                decoded = base64.b64decode(padded_str)
                if len(decoded) >= 32:
                    secrets_to_try.append(decoded)
            except Exception:
                pass
                
            algorithms = ["HS256"]

        payload = None
        last_exception = None
        if alg in ("RS256", "ES256"):
            try:
                payload = jwt.decode(
                    token,
                    secret,
                    algorithms=algorithms,
                    audience=settings.SUPABASE_JWT_AUDIENCE,
                    issuer=issuer,
                    leeway=60,
                    options={
                        "require": ["sub", "exp"],
                        "verify_iss": bool(issuer),
                    },
                    leeway=30,
                )
            except Exception as e:
                last_exception = e
        else:
            for key in secrets_to_try:
                try:
                    payload = jwt.decode(
                        token,
                        key,
                        algorithms=algorithms,
                        audience=settings.SUPABASE_JWT_AUDIENCE,
                        issuer=issuer,
                        leeway=60,
                        options={
                            "require": ["sub", "exp"],
                            "verify_iss": bool(issuer),
                        },
                        leeway=30,
                    )
                    break
                except Exception as e:
                    last_exception = e

        if payload is None:
            if last_exception:
                logger.debug("JWT validation failed: %s", last_exception)
            raise credentials_exception

        sub: str | None = payload.get("sub")
        if sub is None:
            raise credentials_exception

        user_id = UUID(sub)
        request.state.user_id = user_id
        return user_id

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except (jwt.InvalidTokenError, ValueError) as exc:
        logger.debug("JWT validation failed: %s", exc)
        raise credentials_exception

"""Exchange-credential endpoints — encrypted storage, masked retrieval."""

from __future__ import annotations

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from starlette.responses import Response

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.credentials import CredentialCreate, CredentialResponse
from src.apps.services.credential_service import CredentialService

router = APIRouter(prefix="/credentials", tags=["credentials"])

ExchangeName = Literal["binance", "vndirect", "binance_testnet"]
ALLOWED_EXCHANGES = ("binance", "vndirect", "binance_testnet")


def _get_service() -> CredentialService:
    from src.apps.dependencies.supabase import get_supabase_client
    from src.apps.repositories.credential_repository import CredentialRepository

    return CredentialService(CredentialRepository(get_supabase_client()))


HTTP_422 = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)
def _validate_exchange(exchange_name: str) -> str:
    if exchange_name not in ALLOWED_EXCHANGES:
        raise HTTPException(
            status_code=HTTP_422,
            detail=(
                f"Invalid exchange_name: {exchange_name}. Must be one of: "
                f"{', '.join(ALLOWED_EXCHANGES)}."
            ),
        )
    return exchange_name


@router.get("", response_model=list[CredentialResponse])
async def list_credentials(
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
) -> list[CredentialResponse]:
    """List all exchange credentials for the authenticated user (masked)."""
    return await service.list_credentials(user_id)


@router.get("/{exchange_name}", response_model=CredentialResponse)
async def get_credential(
    exchange_name: str,
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
) -> CredentialResponse:
    """Read a single exchange credential (masked, no raw keys)."""
    _validate_exchange(exchange_name)
    return await service.get_credential(user_id, exchange_name)


@router.put("/{exchange_name}", response_model=CredentialResponse)
async def store_or_rotate_credential(
    exchange_name: str,
    body: CredentialCreate,
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
) -> CredentialResponse:
    """Store or rotate exchange credentials (encrypted at rest)."""
    _validate_exchange(exchange_name)
    return await service.store_credential(
        user_id=user_id,
        exchange_name=exchange_name,
        api_key=body.api_key.get_secret_value(),
        secret_key=body.secret_key.get_secret_value(),
        key_label=body.key_label,
    )


@router.delete("/{exchange_name}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
async def delete_credential(
    exchange_name: str,
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
):
    """Permanently delete exchange credentials."""
    _validate_exchange(exchange_name)
    await service.delete_credential(user_id, exchange_name)

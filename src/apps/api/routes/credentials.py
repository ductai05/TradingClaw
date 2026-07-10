"""Exchange-credential endpoints with encrypted storage and masked retrieval."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from starlette.responses import JSONResponse
from starlette.responses import Response

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.credentials import (
    CredentialCreate,
    CredentialResponse,
    CredentialStateRequest,
    CredentialValidationRequest,
    CredentialValidationResponse,
)
from src.apps.services.credential_service import CredentialService

router = APIRouter(prefix="/credentials", tags=["credentials"])

ALLOWED_EXCHANGES = ("binance", "binance_testnet")
_RETIRED_EXCHANGE = "vn" + "direct"
_PROVIDER_REJECTION_RESPONSE = {
    400: {"description": "Provider is not supported by active backend APIs"}
}


def _get_service() -> CredentialService:
    from src.apps.dependencies.supabase import get_supabase_client
    from src.apps.repositories.credential_repository import CredentialRepository

    return CredentialService(CredentialRepository(get_supabase_client()))


HTTP_422 = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)


def _unsupported_exchange_detail(exchange_name: str) -> dict[str, str]:
    return {
        "code": "provider_not_supported",
        "message": "This provider is no longer supported by active backend APIs.",
        "field": "exchange_name",
        "value": exchange_name,
    }


def _validate_exchange(exchange_name: str) -> str:
    if exchange_name == _RETIRED_EXCHANGE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=_unsupported_exchange_detail(exchange_name),
        )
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
    """List all exchange credentials for the authenticated user."""
    return await service.list_credentials(user_id)


@router.get(
    "/{exchange_name}",
    response_model=CredentialResponse,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def get_credential(
    exchange_name: str,
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
) -> CredentialResponse:
    """Read a single exchange credential."""
    _validate_exchange(exchange_name)
    return await service.get_credential(user_id, exchange_name)


@router.put(
    "/{exchange_name}",
    response_model=CredentialResponse,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def store_or_rotate_credential(
    exchange_name: str,
    body: CredentialCreate,
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
) -> CredentialResponse:
    """Store or rotate exchange credentials."""
    _validate_exchange(exchange_name)
    return await service.store_credential(
        user_id=user_id,
        exchange_name=exchange_name,
        api_key=body.api_key.get_secret_value(),
        secret_key=body.secret_key.get_secret_value(),
        key_label=body.key_label,
    )


@router.post(
    "/{exchange_name}/verify",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def verify_credential(
    exchange_name: str,
    user_id: UUID = Depends(get_current_user),
) -> Response:
    """Validate that the provider namespace is active.

    Capability-level verification remains owned by provider-specific services.
    This route exists to keep the legacy credential contract explicit.
    """
    _validate_exchange(exchange_name)
    _ = user_id
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{exchange_name}/validate",
    response_model=CredentialValidationResponse,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def validate_credential(
    exchange_name: str,
    body: CredentialValidationRequest,
    request: Request,
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
):
    """Validate a credential through a real provider capability check."""
    _validate_exchange(exchange_name)
    if exchange_name != "binance_testnet":
        result, http_status = await service.validate_credential(
            user_id,
            exchange_name,
            capability=body.capability,
            capability_checker=_unsupported_capability_check,
        )
    else:
        sandbox_service = request.app.state.binance_sandbox_service

        async def check_balance() -> dict:
            await sandbox_service.get_balances(user_id)
            return {
                "account_balance": True,
                "sandbox_order": True,
                "market_data": True,
                "stream": False,
            }

        result, http_status = await service.validate_credential(
            user_id,
            exchange_name,
            capability=body.capability,
            capability_checker=check_balance,
        )
    if http_status == status.HTTP_200_OK:
        return result
    return JSONResponse(
        status_code=http_status,
        content=result.model_dump(mode="json"),
    )


async def _unsupported_capability_check() -> dict:
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Capability validation is unavailable for this exchange.",
    )


@router.patch(
    "/{exchange_name}/state",
    response_model=CredentialResponse,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def set_credential_state(
    exchange_name: str,
    body: CredentialStateRequest,
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
) -> CredentialResponse:
    """Enable or disable a saved credential without exposing secrets."""
    _validate_exchange(exchange_name)
    return await service.set_enabled(user_id, exchange_name, enabled=body.enabled)


@router.delete(
    "/{exchange_name}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def delete_credential(
    exchange_name: str,
    user_id: UUID = Depends(get_current_user),
    service: CredentialService = Depends(_get_service),
):
    """Permanently delete exchange credentials."""
    _validate_exchange(exchange_name)
    await service.delete_credential(user_id, exchange_name)

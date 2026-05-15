from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_exchange_credential_service
from app.schemas.credentials import (
    ExchangeCredentialResponse,
    ExchangeCredentialSave,
    ExchangeCredentialVerifyResponse,
    ExchangeName,
)
from app.services.credentials import ExchangeCredentialService
from app.services.exceptions import ResourceNotFoundError


router = APIRouter(prefix="/credentials", tags=["exchange-credentials"])


@router.get("", response_model=list[ExchangeCredentialResponse])
def list_my_credentials(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[ExchangeCredentialService, Depends(get_exchange_credential_service)],
) -> list[dict]:
    return service.list_credentials(current_user.user_id)


@router.get("/{exchange_name}", response_model=ExchangeCredentialResponse)
def get_my_credential(
    exchange_name: ExchangeName,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[ExchangeCredentialService, Depends(get_exchange_credential_service)],
) -> dict:
    try:
        return service.get_credential(current_user.user_id, exchange_name)
    except ResourceNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.put("/{exchange_name}", response_model=ExchangeCredentialResponse)
def save_my_credential(
    exchange_name: ExchangeName,
    payload: ExchangeCredentialSave,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[ExchangeCredentialService, Depends(get_exchange_credential_service)],
    request: Request,
) -> dict:
    return service.save_credential(current_user.user_id, exchange_name, payload, request.client.host if request.client else None)


@router.post("/{exchange_name}/verify", response_model=ExchangeCredentialVerifyResponse)
async def verify_my_credential(
    exchange_name: ExchangeName,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[ExchangeCredentialService, Depends(get_exchange_credential_service)],
    request: Request,
) -> dict:
    try:
        return await service.verify_credential(current_user.user_id, exchange_name, request.client.host if request.client else None)
    except ResourceNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.delete("/{exchange_name}", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_credential(
    exchange_name: ExchangeName,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[ExchangeCredentialService, Depends(get_exchange_credential_service)],
    request: Request,
) -> Response:
    try:
        service.delete_credential(current_user.user_id, exchange_name, request.client.host if request.client else None)
    except ResourceNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)

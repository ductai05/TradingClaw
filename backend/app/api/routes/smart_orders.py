from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_smart_order_service
from app.schemas.smart_orders import SmartOrderCreate, SmartOrderEventResponse, SmartOrderResponse, SmartOrderTick
from app.services.exceptions import ResourceNotFoundError
from app.services.smart_orders import SmartOrderService


router = APIRouter(prefix="/smart-orders", tags=["smart-orders"])


@router.post("", response_model=SmartOrderResponse, status_code=status.HTTP_201_CREATED)
def create_smart_order(
    payload: SmartOrderCreate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[SmartOrderService, Depends(get_smart_order_service)],
) -> dict:
    return service.create_order(current_user.user_id, payload)


@router.get("", response_model=list[SmartOrderResponse])
def list_smart_orders(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[SmartOrderService, Depends(get_smart_order_service)],
) -> list[dict]:
    return service.list_orders(current_user.user_id)


@router.get("/{order_id}", response_model=SmartOrderResponse)
def get_smart_order(
    order_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[SmartOrderService, Depends(get_smart_order_service)],
) -> dict:
    try:
        return service.get_order(current_user.user_id, order_id)
    except ResourceNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post("/evaluate", response_model=list[SmartOrderEventResponse])
def evaluate_smart_orders(
    payload: SmartOrderTick,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[SmartOrderService, Depends(get_smart_order_service)],
) -> list[dict]:
    return [event for event in service.evaluate_tick(payload) if event["user_id"] == str(current_user.user_id)]

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_order_service
from app.schemas.orders import OrderCreate, OrderResponse
from app.services.orders import OrderService


router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def place_order(
    payload: OrderCreate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[OrderService, Depends(get_order_service)],
) -> dict:
    return service.place_order(current_user.user_id, payload)


@router.get("", response_model=list[OrderResponse])
def list_orders(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[OrderService, Depends(get_order_service)],
) -> list[dict]:
    return service.list_orders(current_user.user_id)

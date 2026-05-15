from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies.auth import AuthenticatedUser, get_admin_user, get_current_user
from app.dependencies.services import get_llm_usage_service
from app.schemas.llm_usage import LLMUsageCreate, LLMUsageResponse, LLMUsageSummary
from app.services.llm_usage import LLMUsageService


router = APIRouter(prefix="/llm-usage", tags=["llm-usage"])


@router.post("", response_model=LLMUsageResponse)
def log_usage(
    payload: LLMUsageCreate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[LLMUsageService, Depends(get_llm_usage_service)],
) -> dict:
    return service.log_usage(current_user.user_id, payload)


@router.get("/me/summary", response_model=LLMUsageSummary)
def my_summary(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[LLMUsageService, Depends(get_llm_usage_service)],
) -> dict:
    return service.summary(current_user.user_id)


@router.get("/admin/summary", response_model=LLMUsageSummary)
def admin_summary(
    _: Annotated[AuthenticatedUser, Depends(get_admin_user)],
    service: Annotated[LLMUsageService, Depends(get_llm_usage_service)],
) -> dict:
    return service.summary()

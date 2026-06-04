"""Market news summary endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.news import NewsSummaryResponse, NewsSummaryType
from src.apps.schemas.signals import ApiError
from src.apps.services.news_summary_service import NewsSummaryService

router = APIRouter(prefix="/news", tags=["news"])


def _get_summary_service(request: Request) -> NewsSummaryService:
    return request.app.state.news_summary_service


@router.get(
    "/summaries/latest",
    response_model=NewsSummaryResponse,
    responses={
        401: {"model": ApiError, "description": "Missing or invalid JWT"},
        404: {"model": ApiError, "description": "Summary not found"},
    },
)
async def latest_summary(
    summary_type: NewsSummaryType | None = Query(default=None),
    _user_id=Depends(get_current_user),
    service: NewsSummaryService = Depends(_get_summary_service),
) -> NewsSummaryResponse:
    summary = service.latest(summary_type)
    if summary is None:
        raise HTTPException(status_code=404, detail="News summary not found")
    return summary

"""Profile CRUD endpoints — /api/v1/profiles/me."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, status
from starlette.responses import Response

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.profiles import ProfileCreate, ProfileResponse, ProfileUpdate
from src.apps.services.profile_service import ProfileService

router = APIRouter(prefix="/profiles", tags=["profiles"])


def _get_service() -> ProfileService:
    """Provide a ProfileService with the real Supabase repository."""
    from src.apps.dependencies.supabase import get_supabase_client
    from src.apps.repositories.profile_repository import ProfileRepository

    return ProfileService(ProfileRepository(get_supabase_client()))


@router.get("/me", response_model=ProfileResponse)
async def get_my_profile(
    user_id: UUID = Depends(get_current_user),
    service: ProfileService = Depends(_get_service),
) -> ProfileResponse:
    return await service.get_profile(user_id)


@router.post(
    "/me", response_model=ProfileResponse, status_code=status.HTTP_201_CREATED
)
async def create_my_profile(
    body: ProfileCreate,
    user_id: UUID = Depends(get_current_user),
    service: ProfileService = Depends(_get_service),
) -> ProfileResponse:
    return await service.create_profile(user_id, body)


@router.patch("/me", response_model=ProfileResponse)
async def update_my_profile(
    body: ProfileUpdate,
    user_id: UUID = Depends(get_current_user),
    service: ProfileService = Depends(_get_service),
) -> ProfileResponse:
    return await service.update_profile(user_id, body)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
async def delete_my_profile(
    user_id: UUID = Depends(get_current_user),
    service: ProfileService = Depends(_get_service),
):
    await service.delete_profile(user_id)


"""Profile CRUD business logic."""

from __future__ import annotations

from uuid import UUID

from fastapi import HTTPException, status

from src.apps.schemas.profiles import ProfileCreate, ProfileResponse, ProfileUpdate


class ProfileService:
    """Orchestrates profile operations with duplicate/missing checks."""

    def __init__(self, repository) -> None:
        self._repo = repository

    async def get_profile(self, user_id: UUID) -> ProfileResponse:
        row = await self._repo.get_by_user_id(user_id)
        if row is None:
            # Idempotently create a default profile for the user
            default_data = {
                "full_name": "TradingClaw User",
                "risk_level": "medium"
            }
            try:
                row = await self._repo.create(user_id, default_data)
            except Exception:
                # Fallback to raising 404 if creation fails
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Profile not found",
                )
        return ProfileResponse(**row)

    async def create_profile(
        self, user_id: UUID, data: ProfileCreate
    ) -> ProfileResponse:
        existing = await self._repo.get_by_user_id(user_id)
        if existing:
            raise HTTPException(status.HTTP_409_CONFLICT, "Profile already exists")
        row = await self._repo.create(user_id, data.model_dump(exclude_none=True))
        return ProfileResponse(**row)

    async def update_profile(
        self, user_id: UUID, data: ProfileUpdate
    ) -> ProfileResponse:
        existing = await self._repo.get_by_user_id(user_id)
        if not existing:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")
        row = await self._repo.update(user_id, data.model_dump(exclude_none=True))
        return ProfileResponse(**row)

    async def delete_profile(self, user_id: UUID) -> None:
        deleted = await self._repo.delete(user_id)
        if not deleted:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")

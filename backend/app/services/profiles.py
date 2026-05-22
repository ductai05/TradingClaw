from __future__ import annotations

from uuid import UUID

from app.repositories.profiles import UserProfileRepository
from app.schemas.profiles import UserProfileCreate, UserProfileUpdate
from app.services.exceptions import ResourceConflictError, ResourceNotFoundError


class UserProfileService:
    def __init__(self, repository: UserProfileRepository) -> None:
        self._repository = repository

    def get_profile(self, user_id: UUID) -> dict:
        profile = self._repository.get_by_user_id(str(user_id))
        if profile is None:
            raise ResourceNotFoundError("Profile not found.")
        return profile

    def create_profile(self, user_id: UUID, payload: UserProfileCreate) -> dict:
        existing = self._repository.get_by_user_id(str(user_id))
        if existing is not None:
            raise ResourceConflictError("Profile already exists for this user.")

        data = payload.model_dump(mode="json")
        data["user_id"] = str(user_id)
        return self._repository.create(data)

    def update_profile(self, user_id: UUID, payload: UserProfileUpdate) -> dict:
        data = payload.model_dump(mode="json", exclude_unset=True)
        if not data:
            return self.get_profile(user_id)

        updated = self._repository.update_by_user_id(str(user_id), data)
        if updated is None:
            raise ResourceNotFoundError("Profile not found.")
        return updated

    def delete_profile(self, user_id: UUID) -> None:
        deleted = self._repository.delete_by_user_id(str(user_id))
        if not deleted:
            raise ResourceNotFoundError("Profile not found.")

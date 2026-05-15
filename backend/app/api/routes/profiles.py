from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_profile_service
from app.schemas.profiles import UserProfileCreate, UserProfileResponse, UserProfileUpdate
from app.services.exceptions import ResourceConflictError, ResourceNotFoundError
from app.services.profiles import UserProfileService


router = APIRouter(prefix="/profiles", tags=["profiles"])


@router.get("/me", response_model=UserProfileResponse)
def get_my_profile(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[UserProfileService, Depends(get_profile_service)],
) -> dict:
    try:
        return service.get_profile(current_user.user_id)
    except ResourceNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post("/me", response_model=UserProfileResponse, status_code=status.HTTP_201_CREATED)
def create_my_profile(
    payload: UserProfileCreate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[UserProfileService, Depends(get_profile_service)],
) -> dict:
    try:
        return service.create_profile(current_user.user_id, payload)
    except ResourceConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc


@router.patch("/me", response_model=UserProfileResponse)
def update_my_profile(
    payload: UserProfileUpdate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[UserProfileService, Depends(get_profile_service)],
) -> dict:
    try:
        return service.update_profile(current_user.user_id, payload)
    except ResourceNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_profile(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[UserProfileService, Depends(get_profile_service)],
) -> Response:
    try:
        service.delete_profile(current_user.user_id)
    except ResourceNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)

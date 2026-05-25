"""Phase 3A bot simulation endpoints."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.bot_engine import (
    SimulationCreate,
    SimulationResponse,
    StopResponse,
    TickInput,
    TickResponse,
)
from src.apps.services.simulation_store import (
    SimulationNotFoundError,
    SimulationStore,
    TerminalStateError,
)

router = APIRouter(prefix="/bots", tags=["Bot Engine"])


def _get_store(request: Request) -> SimulationStore:
    return request.app.state.simulation_store


@router.post(
    "/simulations",
    response_model=SimulationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_simulation(
    body: SimulationCreate,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> SimulationResponse:
    return store.create(user_id, body)


@router.get("/simulations/{simulation_id}", response_model=SimulationResponse)
async def get_simulation(
    simulation_id: UUID,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> SimulationResponse:
    simulation = store.get(user_id, simulation_id)
    if simulation is None:
        raise HTTPException(status_code=404, detail="Simulation not found")
    return simulation


@router.post("/simulations/{simulation_id}/ticks", response_model=TickResponse)
async def process_tick(
    simulation_id: UUID,
    body: TickInput,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> TickResponse:
    try:
        return store.process_tick(user_id, simulation_id, body)
    except SimulationNotFoundError:
        raise HTTPException(status_code=404, detail="Simulation not found")


@router.post("/simulations/{simulation_id}/stop", response_model=StopResponse)
async def stop_simulation(
    simulation_id: UUID,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> StopResponse:
    try:
        return store.stop(user_id, simulation_id)
    except SimulationNotFoundError:
        raise HTTPException(status_code=404, detail="Simulation not found")
    except TerminalStateError:
        raise HTTPException(status_code=409, detail="Simulation is already terminal")

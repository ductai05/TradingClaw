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
    request: Request,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> SimulationResponse:
    simulation = store.create(user_id, body)
    evaluator = getattr(request.app.state, "bot_tick_evaluator", None)
    if evaluator is not None:
        evaluator.register_symbol(simulation.symbol)
    return simulation


@router.get(
    "/simulations",
    response_model=list[SimulationResponse],
    responses={401: {"description": "Missing or invalid Supabase JWT"}},
)
async def list_simulations(
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> list[SimulationResponse]:
    return store.list_by_user(user_id)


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
    request: Request,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> TickResponse:
    try:
        response = await store.process_tick_with_execution(
            user_id,
            simulation_id,
            body,
            getattr(request.app.state, "binance_sandbox_service", None),
        )
    except SimulationNotFoundError:
        raise HTTPException(status_code=404, detail="Simulation not found")
    evaluator = getattr(request.app.state, "bot_tick_evaluator", None)
    if evaluator is not None and not store.has_running_symbol(body.symbol):
        evaluator.unregister_symbol(body.symbol)
    return response


@router.post("/simulations/{simulation_id}/stop", response_model=StopResponse)
async def stop_simulation(
    simulation_id: UUID,
    request: Request,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> StopResponse:
    try:
        response = store.stop(user_id, simulation_id)
    except SimulationNotFoundError:
        raise HTTPException(status_code=404, detail="Simulation not found")
    except TerminalStateError:
        raise HTTPException(status_code=409, detail="Simulation is already terminal")
    evaluator = getattr(request.app.state, "bot_tick_evaluator", None)
    simulation = store.get(user_id, simulation_id)
    if evaluator is not None and simulation is not None:
        evaluator.unregister_symbol(simulation.symbol)
    return response


@router.post("/simulations/{simulation_id}/start", response_model=SimulationResponse)
async def start_simulation(
    simulation_id: UUID,
    request: Request,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> SimulationResponse:
    try:
        response = store.start(user_id, simulation_id)
    except SimulationNotFoundError:
        raise HTTPException(status_code=404, detail="Simulation not found")
    evaluator = getattr(request.app.state, "bot_tick_evaluator", None)
    if evaluator is not None:
        evaluator.register_symbol(response.symbol)
    return response


@router.delete("/simulations/{simulation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_simulation(
    simulation_id: UUID,
    request: Request,
    user_id: UUID = Depends(get_current_user),
    store: SimulationStore = Depends(_get_store),
) -> None:
    try:
        simulation = store.get(user_id, simulation_id)
        if simulation is None:
            raise SimulationNotFoundError(str(simulation_id))
        store.delete(user_id, simulation_id)
    except SimulationNotFoundError:
        raise HTTPException(status_code=404, detail="Simulation not found")
    evaluator = getattr(request.app.state, "bot_tick_evaluator", None)
    if evaluator is not None and simulation is not None:
        if not store.has_running_symbol(simulation.symbol):
            evaluator.unregister_symbol(simulation.symbol)

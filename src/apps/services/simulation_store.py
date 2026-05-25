"""In-memory Phase 3A simulation store."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

from src.apps.schemas.bot_engine import (
    Alert,
    AlertListResponse,
    OCOState,
    SimulationCreate,
    SimulationResponse,
    SimulationStatus,
    SimulationType,
    StopResponse,
    TickInput,
    TickResponse,
    TrailingStopState,
)
from src.apps.services.bot_engine import evaluate_oco, evaluate_trailing_stop


class SimulationNotFoundError(Exception):
    """Raised when a simulation is not visible to the current user."""


class TerminalStateError(Exception):
    """Raised when a requested transition is invalid for terminal state."""


class SimulationStore:
    """In-memory simulation state keyed by simulation_id and scoped by user_id."""

    def __init__(self) -> None:
        self._simulations: dict[UUID, SimulationResponse] = {}

    def create(self, user_id: UUID, create_req: SimulationCreate) -> SimulationResponse:
        now = datetime.now(timezone.utc)
        simulation_id = uuid4()
        if create_req.simulation_type == SimulationType.TRAILING_STOP:
            runtime_state = TrailingStopState(
                peak_price=create_req.config.entry_price,
                triggered=False,
            )
        else:
            runtime_state = OCOState()

        simulation = SimulationResponse(
            simulation_id=simulation_id,
            user_id=user_id,
            simulation_type=create_req.simulation_type,
            symbol=create_req.symbol,
            config=create_req.config,
            status=SimulationStatus.RUNNING,
            runtime_state=runtime_state,
            alerts=[],
            created_at=now,
            updated_at=now,
        )
        self._simulations[simulation_id] = simulation
        return simulation

    def get(self, user_id: UUID, simulation_id: UUID) -> SimulationResponse | None:
        simulation = self._simulations.get(simulation_id)
        if simulation is None or simulation.user_id != user_id:
            return None
        return simulation

    def list_by_user(self, user_id: UUID) -> list[SimulationResponse]:
        return [
            simulation
            for simulation in self._simulations.values()
            if simulation.user_id == user_id
        ]

    def process_tick(
        self,
        user_id: UUID,
        simulation_id: UUID,
        tick: TickInput,
    ) -> TickResponse:
        simulation = self.get(user_id, simulation_id)
        if simulation is None:
            raise SimulationNotFoundError(str(simulation_id))

        if simulation.status != SimulationStatus.RUNNING:
            return TickResponse(
                simulation_id=simulation.simulation_id,
                status=simulation.status,
                runtime_state=simulation.runtime_state,
                alert=None,
                tick_processed=False,
            )

        if simulation.simulation_type == SimulationType.TRAILING_STOP:
            runtime_state, alert = evaluate_trailing_stop(
                simulation.config,
                simulation.runtime_state,
                tick,
                simulation.simulation_id,
            )
        else:
            runtime_state, alert = evaluate_oco(
                simulation.config,
                simulation.runtime_state,
                tick,
                simulation.simulation_id,
            )

        simulation.runtime_state = runtime_state
        simulation.updated_at = tick.timestamp
        if alert is not None:
            simulation.alerts.append(alert)
            simulation.status = SimulationStatus.TRIGGERED

        return TickResponse(
            simulation_id=simulation.simulation_id,
            status=simulation.status,
            runtime_state=simulation.runtime_state,
            alert=alert,
            tick_processed=True,
        )

    def stop(self, user_id: UUID, simulation_id: UUID) -> StopResponse:
        simulation = self.get(user_id, simulation_id)
        if simulation is None:
            raise SimulationNotFoundError(str(simulation_id))
        if simulation.status != SimulationStatus.RUNNING:
            raise TerminalStateError(str(simulation_id))

        simulation.status = SimulationStatus.STOPPED
        simulation.updated_at = datetime.now(timezone.utc)
        return StopResponse(
            simulation_id=simulation.simulation_id,
            status=simulation.status,
            message="Simulation stopped successfully",
        )

    def get_all_alerts(self, user_id: UUID, limit: int = 50) -> list[Alert]:
        alerts = [
            alert
            for simulation in self.list_by_user(user_id)
            for alert in simulation.alerts
        ]
        alerts.sort(key=lambda alert: alert.created_at, reverse=True)
        return alerts[:limit]

    def get_alert_total(self, user_id: UUID) -> int:
        return sum(len(simulation.alerts) for simulation in self.list_by_user(user_id))

    def get_status_summary(self, user_id: UUID) -> dict[str, object]:
        simulations = self.list_by_user(user_id)
        by_status = {"running": 0, "triggered": 0, "stopped": 0}
        for simulation in simulations:
            if simulation.status == SimulationStatus.RUNNING:
                by_status["running"] += 1
            elif simulation.status == SimulationStatus.TRIGGERED:
                by_status["triggered"] += 1
            elif simulation.status == SimulationStatus.STOPPED:
                by_status["stopped"] += 1
        return {
            "total_simulations": len(simulations),
            "by_status": by_status,
        }

    def get_alert_by_id_for_user(
        self,
        user_id: UUID,
        alert_id: UUID,
    ) -> Alert | None:
        for simulation in self.list_by_user(user_id):
            for alert in simulation.alerts:
                if alert.alert_id == alert_id:
                    return alert
        return None

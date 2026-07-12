"""In-memory simulation store and evaluation orchestration."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import UUID, uuid4

from src.apps.schemas.binance_sandbox import SandboxOrderRequest
from src.apps.schemas.bot_engine import (
    Alert,
    OCOState,
    OrderExecution,
    OrderExecutionStatus,
    SimulationCreate,
    SimulationResponse,
    SimulationStatus,
    SimulationType,
    StopResponse,
    TickInput,
    TickResponse,
    TrailingStopState,
)
from src.apps.services.binance_sandbox_service import (
    SandboxAccountNotConfigured,
    SandboxServiceError,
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
            symbol=create_req.symbol.upper(),
            config=create_req.config,
            status=SimulationStatus.RUNNING,
            runtime_state=runtime_state,
            execution_intent=create_req.execution_intent,
            order_execution=None,
            alerts=[],
            last_tick_at=None,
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

    def list_running_by_symbol(self, symbol: str) -> list[SimulationResponse]:
        normalized = symbol.upper()
        return [
            simulation
            for simulation in self._simulations.values()
            if simulation.symbol.upper() == normalized
            and simulation.status == SimulationStatus.RUNNING
        ]

    def has_running_symbol(self, symbol: str) -> bool:
        return bool(self.list_running_by_symbol(symbol))

    def active_symbols(self) -> set[str]:
        return {simulation.symbol for simulation in self._simulations.values()
                if simulation.status == SimulationStatus.RUNNING}

    def process_tick(
        self,
        user_id: UUID,
        simulation_id: UUID,
        tick: TickInput,
    ) -> TickResponse:
        simulation = self.get(user_id, simulation_id)
        if simulation is None:
            raise SimulationNotFoundError(str(simulation_id))
        return self._process_visible_tick(simulation, tick)

    async def process_tick_with_execution(
        self,
        user_id: UUID,
        simulation_id: UUID,
        tick: TickInput,
        sandbox_service: Any | None = None,
    ) -> TickResponse:
        simulation = self.get(user_id, simulation_id)
        if simulation is None:
            raise SimulationNotFoundError(str(simulation_id))
        
        # Prevent manual REST ticks from being discarded as outdated due to active WebSocket ticks
        if simulation.last_tick_at is not None and tick.timestamp <= simulation.last_tick_at:
            from datetime import timedelta
            tick.timestamp = simulation.last_tick_at + timedelta(milliseconds=1)

        response = self._process_visible_tick(simulation, tick)
        if response.alert is not None:
            await self._submit_sandbox_order(simulation, response.alert, sandbox_service)
            response.order_execution = simulation.order_execution
        return response

    async def process_symbol_tick_with_execution(
        self,
        symbol: str,
        tick: TickInput,
        sandbox_service: Any | None = None,
    ) -> list[TickResponse]:
        results: list[TickResponse] = []
        for simulation in list(self.list_running_by_symbol(symbol)):
            response = self._process_visible_tick(simulation, tick)
            if response.alert is not None:
                await self._submit_sandbox_order(simulation, response.alert, sandbox_service)
                response.order_execution = simulation.order_execution
            results.append(response)
        return results

    def _process_visible_tick(
        self,
        simulation: SimulationResponse,
        tick: TickInput,
    ) -> TickResponse:
        if simulation.status != SimulationStatus.RUNNING:
            return TickResponse(
                simulation_id=simulation.simulation_id,
                status=simulation.status,
                runtime_state=simulation.runtime_state,
                alert=None,
                tick_processed=False,
                order_execution=simulation.order_execution,
            )

        if simulation.symbol.upper() != tick.symbol.upper():
            return TickResponse(
                simulation_id=simulation.simulation_id,
                status=simulation.status,
                runtime_state=simulation.runtime_state,
                alert=None,
                tick_processed=False,
                order_execution=simulation.order_execution,
            )

        if simulation.last_tick_at is not None and tick.timestamp <= simulation.last_tick_at:
            return TickResponse(
                simulation_id=simulation.simulation_id,
                status=simulation.status,
                runtime_state=simulation.runtime_state,
                alert=None,
                tick_processed=False,
                order_execution=simulation.order_execution,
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
        simulation.last_tick_at = tick.timestamp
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
            order_execution=simulation.order_execution,
        )

    async def _submit_sandbox_order(
        self,
        simulation: SimulationResponse,
        alert: Alert,
        sandbox_service: Any | None,
    ) -> None:
        intent = simulation.execution_intent
        if not intent.enabled or simulation.order_execution is not None:
            return

        client_order_id = f"bot-{simulation.simulation_id.hex[:20]}"
        triggered_leg = str(alert.metadata.get("triggered_side") or "trailing_stop")

        if sandbox_service is None:
            simulation.order_execution = self._execution_failure(
                status=OrderExecutionStatus.BLOCKED,
                client_order_id=client_order_id,
                triggered_leg=triggered_leg,
                code="sandbox_service_unavailable",
                message="Sandbox order service is not configured",
            )
            return

        try:
            request = SandboxOrderRequest(
                symbol=simulation.symbol,
                side=intent.side,
                type=intent.type,
                quantity=intent.quantity,
                quote_order_qty=intent.quote_order_qty,
                price=intent.price,
                time_in_force=intent.time_in_force,
                client_order_id=client_order_id,
            )
            order = await sandbox_service.create_sandbox_order(
                simulation.user_id,
                request,
            )
        except SandboxAccountNotConfigured as exc:
            simulation.order_execution = self._execution_failure(
                status=OrderExecutionStatus.BLOCKED,
                client_order_id=client_order_id,
                triggered_leg=triggered_leg,
                code=exc.code,
                message=exc.message,
            )
        except SandboxServiceError as exc:
            simulation.order_execution = self._execution_failure(
                status=OrderExecutionStatus.FAILED,
                client_order_id=client_order_id,
                triggered_leg=triggered_leg,
                code=exc.code,
                message=exc.message,
            )
        except Exception:
            simulation.order_execution = self._execution_failure(
                status=OrderExecutionStatus.FAILED,
                client_order_id=client_order_id,
                triggered_leg=triggered_leg,
                code="sandbox_order_failed",
                message="Sandbox order execution failed",
            )
        else:
            simulation.order_execution = OrderExecution(
                status=OrderExecutionStatus.SUBMITTED,
                idempotency_key=client_order_id,
                sandbox_order_id=order.order_id,
                client_order_id=order.client_order_id,
                failure_code=None,
                failure_message=None,
                triggered_leg=triggered_leg,
                updated_at=datetime.now(timezone.utc),
            )

    def _execution_failure(
        self,
        *,
        status: OrderExecutionStatus,
        client_order_id: str,
        triggered_leg: str,
        code: str,
        message: str,
    ) -> OrderExecution:
        return OrderExecution(
            status=status,
            idempotency_key=client_order_id,
            sandbox_order_id=None,
            client_order_id=client_order_id,
            failure_code=code,
            failure_message=message,
            triggered_leg=triggered_leg,
            updated_at=datetime.now(timezone.utc),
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

    def start(self, user_id: UUID, simulation_id: UUID) -> SimulationResponse:
        simulation = self.get(user_id, simulation_id)
        if simulation is None:
            raise SimulationNotFoundError(str(simulation_id))
        simulation.status = SimulationStatus.RUNNING
        simulation.updated_at = datetime.now(timezone.utc)
        return simulation

    def delete(self, user_id: UUID, simulation_id: UUID) -> None:
        simulation = self.get(user_id, simulation_id)
        if simulation is None:
            raise SimulationNotFoundError(str(simulation_id))
        self._simulations.pop(simulation_id, None)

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

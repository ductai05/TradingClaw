"""Deterministic Phase 3A monitor service."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from src.apps.schemas.bot_engine import AlertListResponse, MonitorStatusResponse
from src.apps.services.simulation_store import SimulationStore


class MonitorService:
    """Aggregate current-user simulation status and component health."""

    def __init__(self, store: SimulationStore, app_state: object) -> None:
        self._store = store
        self._app_state = app_state

    def get_status(self, user_id: UUID) -> MonitorStatusResponse:
        summary = self._store.get_status_summary(user_id)
        return MonitorStatusResponse(
            total_simulations=summary["total_simulations"],
            by_status=summary["by_status"],
            components=self._component_health(),
            timestamp=datetime.now(timezone.utc),
        )

    def get_alerts(self, user_id: UUID, limit: int = 50) -> AlertListResponse:
        return AlertListResponse(
            alerts=self._store.get_all_alerts(user_id, limit=limit),
            total=self._store.get_alert_total(user_id),
            limit=limit,
        )

    def _component_health(self) -> dict[str, str]:
        return {
            "bot_engine": "healthy" if hasattr(self._app_state, "simulation_store") else "unavailable",
            "bot_tick_evaluator": "healthy" if hasattr(self._app_state, "bot_tick_evaluator") else "unavailable",
            "websocket_manager": "healthy" if hasattr(self._app_state, "ws_manager") else "unavailable",
            "market_data_service": "healthy" if hasattr(self._app_state, "market_data_service") else "unavailable",
            "backend": "healthy",
        }

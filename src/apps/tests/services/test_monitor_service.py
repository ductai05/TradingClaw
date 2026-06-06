import pytest
from uuid import uuid4
from types import SimpleNamespace

from src.apps.services.monitor_service import MonitorService

def test_get_status(simulation_store):
    app_state = SimpleNamespace(
        simulation_store=simulation_store,
        bot_tick_evaluator=object(),
        ws_manager=object(),
        market_data_service=object(),
    )
    service = MonitorService(simulation_store, app_state)
    user_id = uuid4()
    
    status = service.get_status(user_id)
    assert status.total_simulations == 0
    assert status.by_status == {"running": 0, "triggered": 0, "stopped": 0}
    assert status.components["bot_engine"] == "healthy"
    assert status.components["bot_tick_evaluator"] == "healthy"
    assert status.components["websocket_manager"] == "healthy"
    assert status.components["market_data_service"] == "healthy"
    assert status.components["backend"] == "healthy"
    assert status.timestamp is not None

def test_get_status_unavailable_components(simulation_store):
    app_state = SimpleNamespace() # no components
    service = MonitorService(simulation_store, app_state)
    user_id = uuid4()
    
    status = service.get_status(user_id)
    assert status.components["bot_engine"] == "unavailable"
    assert status.components["bot_tick_evaluator"] == "unavailable"
    assert status.components["websocket_manager"] == "unavailable"
    assert status.components["market_data_service"] == "unavailable"
    assert status.components["backend"] == "healthy"

def test_get_alerts(simulation_store):
    app_state = SimpleNamespace()
    service = MonitorService(simulation_store, app_state)
    user_id = uuid4()
    
    alerts = service.get_alerts(user_id)
    assert alerts.total == 0
    assert alerts.alerts == []
    assert alerts.limit == 50

def test_get_alerts_with_limit(simulation_store):
    app_state = SimpleNamespace()
    service = MonitorService(simulation_store, app_state)
    user_id = uuid4()
    
    alerts = service.get_alerts(user_id, limit=10)
    assert alerts.limit == 10

def test_get_alerts_ordering(simulation_store):
    from datetime import datetime, timedelta, timezone
    from src.apps.schemas.bot_engine import Alert, AlertType, TickInput, SimulationResponse, SimulationType, TrailingStopConfig, SimulationStatus, TrailingStopState, SandboxExecutionIntent
    
    app_state = SimpleNamespace()
    service = MonitorService(simulation_store, app_state)
    user_id = uuid4()
    
    now = datetime.now(timezone.utc)
    tick = TickInput(symbol="BTCUSDT", price="50000", timestamp=now)
    
    alert1 = Alert(
        alert_id=uuid4(),
        simulation_id=uuid4(),
        alert_type=AlertType.TRAILING_STOP_TRIGGERED,
        trigger_price="50000",
        tick=tick,
        metadata={},
        created_at=now - timedelta(minutes=5)
    )
    alert2 = Alert(
        alert_id=uuid4(),
        simulation_id=uuid4(),
        alert_type=AlertType.TRAILING_STOP_TRIGGERED,
        trigger_price="50000",
        tick=tick,
        metadata={},
        created_at=now - timedelta(minutes=1)
    )
    alert3 = Alert(
        alert_id=uuid4(),
        simulation_id=uuid4(),
        alert_type=AlertType.TRAILING_STOP_TRIGGERED,
        trigger_price="50000",
        tick=tick,
        metadata={},
        created_at=now - timedelta(minutes=10)
    )
    
    sim_id = uuid4()
    sim = SimulationResponse(
        simulation_id=sim_id,
        user_id=user_id,
        simulation_type=SimulationType.TRAILING_STOP,
        symbol="BTCUSDT",
        config=TrailingStopConfig(entry_price="50000", trailing_distance="1000"),
        status=SimulationStatus.TRIGGERED,
        runtime_state=TrailingStopState(peak_price="50000", triggered=True),
        execution_intent=SandboxExecutionIntent(enabled=False),
        order_execution=None,
        alerts=[alert1, alert2, alert3],
        last_tick_at=now,
        created_at=now,
        updated_at=now,
    )
    simulation_store._simulations[sim_id] = sim
    
    alerts_response = service.get_alerts(user_id)
    assert alerts_response.total == 3
    # Check ordering by created_at descending
    assert alerts_response.alerts[0].alert_id == alert2.alert_id  # newest (-1 min)
    assert alerts_response.alerts[1].alert_id == alert1.alert_id  # middle (-5 min)
    assert alerts_response.alerts[2].alert_id == alert3.alert_id  # oldest (-10 min)

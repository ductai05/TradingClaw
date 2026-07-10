import pytest
from uuid import uuid4
from datetime import datetime, timezone

from src.apps.schemas.bot_engine import (
    Alert, AlertType, SimulationResponse, SimulationStatus, 
    SimulationType, OCOState, TrailingStopState, SandboxExecutionIntent,
    TrailingStopConfig, OCOConfig, TickInput
)
from src.apps.services.tutor_service import TutorService, UnknownTopicError, AlertNotFoundError

def test_explain_trailing_stop(simulation_store):
    service = TutorService(simulation_store)
    explanation = service.explain(uuid4(), "trailing_stop")
    assert explanation.topic == "trailing_stop"
    assert "trailing stop simulation" in explanation.explanation

def test_explain_oco(simulation_store):
    service = TutorService(simulation_store)
    explanation = service.explain(uuid4(), "oco")
    assert explanation.topic == "oco"
    assert "OCO simulation watches" in explanation.explanation

def test_explain_limitations(simulation_store):
    service = TutorService(simulation_store)
    explanation = service.explain(uuid4(), "limitations")
    assert explanation.topic == "limitations"
    assert "sandbox execution is enabled" in explanation.explanation

def test_explain_unknown_topic(simulation_store):
    service = TutorService(simulation_store)
    with pytest.raises(UnknownTopicError):
        service.explain(uuid4(), "unknown")

def test_explain_alert_not_found(simulation_store):
    service = TutorService(simulation_store)
    with pytest.raises(AlertNotFoundError):
        service.explain(uuid4(), "alert", None)
    
    with pytest.raises(AlertNotFoundError):
        service.explain(uuid4(), "alert", uuid4())

def test_explain_trailing_alert(simulation_store):
    service = TutorService(simulation_store)
    user_id = uuid4()
    alert_id = uuid4()
    
    tick = TickInput(symbol="BTCUSDT", price="49000", timestamp=datetime.now(timezone.utc))
    
    alert = Alert(
        alert_id=alert_id,
        simulation_id=uuid4(),
        alert_type=AlertType.TRAILING_STOP_TRIGGERED,
        trigger_price="49000",
        tick=tick,
        metadata={
            "peak_price": "50000",
            "trailing_distance": "1000",
            "trigger_threshold": "49000",
        },
        created_at=datetime.now(timezone.utc)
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
        alerts=[alert],
        last_tick_at=datetime.now(timezone.utc),
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    simulation_store._simulations[sim_id] = sim
    
    explanation = service.explain(user_id, "alert", alert_id)
    assert explanation.topic == "alert"
    assert explanation.parameters["alert_id"] == str(alert_id)
    assert explanation.parameters["trigger_price"] == "49000"
    assert "trailing stop alert" in explanation.explanation

def test_explain_oco_alert(simulation_store):
    service = TutorService(simulation_store)
    user_id = uuid4()
    alert_id = uuid4()
    
    tick = TickInput(symbol="BTCUSDT", price="51000", timestamp=datetime.now(timezone.utc))
    
    alert = Alert(
        alert_id=alert_id,
        simulation_id=uuid4(),
        alert_type=AlertType.TAKE_PROFIT_TRIGGERED,
        trigger_price="51000",
        tick=tick,
        metadata={
            "triggered_side": "take_profit",
            "take_profit_price": "51000",
            "stop_loss_price": "49000",
        },
        created_at=datetime.now(timezone.utc)
    )
    
    sim_id = uuid4()
    sim = SimulationResponse(
        simulation_id=sim_id,
        user_id=user_id,
        simulation_type=SimulationType.OCO,
        symbol="BTCUSDT",
        config=OCOConfig(entry_price="50000", take_profit_price="51000", stop_loss_price="49000"),
        status=SimulationStatus.TRIGGERED,
        runtime_state=OCOState(triggered_side="take_profit"),
        execution_intent=SandboxExecutionIntent(enabled=False),
        order_execution=None,
        alerts=[alert],
        last_tick_at=datetime.now(timezone.utc),
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    simulation_store._simulations[sim_id] = sim
    
    explanation = service.explain(user_id, "alert", alert_id)
    assert explanation.topic == "alert"
    assert explanation.parameters["alert_id"] == str(alert_id)
    assert explanation.parameters["triggered_side"] == "take_profit"
    assert "OCO alert" in explanation.explanation

def test_tutor_alert_cross_user_404(simulation_store):
    service = TutorService(simulation_store)
    user_a = uuid4()
    user_b = uuid4()
    alert_id = uuid4()
    
    tick = TickInput(symbol="BTCUSDT", price="51000", timestamp=datetime.now(timezone.utc))
    alert = Alert(
        alert_id=alert_id,
        simulation_id=uuid4(),
        alert_type=AlertType.TAKE_PROFIT_TRIGGERED,
        trigger_price="51000",
        tick=tick,
        metadata={
            "triggered_side": "take_profit",
            "take_profit_price": "51000",
            "stop_loss_price": "49000",
        },
        created_at=datetime.now(timezone.utc)
    )
    
    sim_id = uuid4()
    sim = SimulationResponse(
        simulation_id=sim_id,
        user_id=user_a, # Owned by User A
        simulation_type=SimulationType.OCO,
        symbol="BTCUSDT",
        config=OCOConfig(entry_price="50000", take_profit_price="51000", stop_loss_price="49000"),
        status=SimulationStatus.TRIGGERED,
        runtime_state=OCOState(triggered_side="take_profit"),
        execution_intent=SandboxExecutionIntent(enabled=False),
        order_execution=None,
        alerts=[alert],
        last_tick_at=datetime.now(timezone.utc),
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    simulation_store._simulations[sim_id] = sim
    
    # User B trying to access User A's alert
    with pytest.raises(AlertNotFoundError):
        service.explain(user_b, "alert", alert_id)
    
    # User A can access their own alert
    explanation = service.explain(user_a, "alert", alert_id)
    assert explanation.topic == "alert"

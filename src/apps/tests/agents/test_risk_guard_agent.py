"""Unit tests for RiskGuardAgent classification, fail-open, and enforce logging."""

from __future__ import annotations

from decimal import Decimal
from datetime import datetime, timezone

import pytest

from src.apps.agents.risk_guard_agent import RiskGuardAgent
from src.apps.schemas.ml import IsolationForestAnomalyResponse
from src.apps.services.feature_extractor import OrderAttempt

NOW = datetime(2026, 7, 4, 21, 0, tzinfo=timezone.utc)

# Fixture vectors (design doc §5.2), FEATURE_ORDER positions.
FOMO_VEC = [1, 120, 0, 0.0, 1.0, 4.5, 0.90, 1, 21]
REVENGE_VEC = [9, 45, 3, -8.4, 2.7, 0.2, 0.85, 0, 2]
NORMAL_VEC = [1, 3600, 0, 1.2, 1.0, 0.3, 0.10, 0, 14]


class StubExtractor:
    def __init__(self, vector):
        self._vector = vector

    async def build(self, user_id, attempt):
        return list(self._vector)


class StubMLClient:
    def __init__(self, response):
        self._response = response

    async def evaluate_risk_guard(self, features):
        return self._response


class RecordingPsych:
    def __init__(self):
        self.calls = []

    async def log_flag(self, user_id, flag, *, order_ids=None, overridden=False):
        self.calls.append({"flag": flag, "overridden": overridden})


def _anom(is_anomaly=True, severity="high", score="-0.13"):
    return IsolationForestAnomalyResponse(
        state="available", is_anomaly=is_anomaly, anomaly_score=score, severity=severity)


def _attempt():
    return OrderAttempt("BTCUSDT", "buy", Decimal("1"), Decimal("100"), NOW)


def test_classify_labels():
    assert RiskGuardAgent._classify(FOMO_VEC)[0] == "fomo"
    assert RiskGuardAgent._classify(REVENGE_VEC)[0] == "revenge"
    # anomalous but neither pattern -> behavioral
    generic = [7, 500, 0, 0.0, 1.0, 0.5, 0.5, 0, 12]
    assert RiskGuardAgent._classify(generic)[0] == "behavioral"


@pytest.mark.asyncio
async def test_evaluate_flags_fomo_when_anomalous():
    agent = RiskGuardAgent(StubExtractor(FOMO_VEC), StubMLClient(_anom()), RecordingPsych())
    verdict = await agent.evaluate("u", _attempt())
    assert verdict.is_anomaly is True
    assert verdict.flag == "fomo"
    assert verdict.degraded is False
    assert verdict.score == pytest.approx(-0.13)


@pytest.mark.asyncio
async def test_evaluate_fails_open_when_ml_unavailable():
    resp = IsolationForestAnomalyResponse(state="unavailable")
    agent = RiskGuardAgent(StubExtractor(FOMO_VEC), StubMLClient(resp), RecordingPsych())
    verdict = await agent.evaluate("u", _attempt())
    assert verdict.is_anomaly is False
    assert verdict.degraded is True
    assert "ml_unavailable" in verdict.reasons


@pytest.mark.asyncio
async def test_enforce_logs_flag_with_override_flag():
    psych = RecordingPsych()
    agent = RiskGuardAgent(StubExtractor(FOMO_VEC), StubMLClient(_anom()), psych)
    await agent.enforce("u", _attempt(), confirmed=True)
    assert psych.calls == [{"flag": "fomo", "overridden": True}]


@pytest.mark.asyncio
async def test_enforce_does_not_log_when_normal():
    psych = RecordingPsych()
    agent = RiskGuardAgent(StubExtractor(NORMAL_VEC), StubMLClient(_anom(is_anomaly=False, severity="low")), psych)
    verdict = await agent.enforce("u", _attempt(), confirmed=False)
    assert verdict.is_anomaly is False
    assert psych.calls == []

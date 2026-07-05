"""Unit tests for the frozen feature contract (src/ml/features.py)."""

from __future__ import annotations

import pytest

from src.ml import features as F


def test_feature_order_is_nine_and_stable():
    assert F.N_FEATURES == 9
    assert F.FEATURE_ORDER[0] == "trade_frequency_1h"
    assert F.FEATURE_ORDER[-1] == "hour_of_day"


def test_emotion_score_mapping_and_default():
    assert F.emotion_score("greedy") == 0.90
    assert F.emotion_score("neutral") == 0.10
    assert F.emotion_score(None) == F.DEFAULT_EMOTION_SCORE
    assert F.emotion_score("unknown-emotion") == F.DEFAULT_EMOTION_SCORE


def test_loss_streak_counts_trailing_losses_only():
    assert F.loss_streak([]) == 0.0
    assert F.loss_streak([1.0, -2.0, -3.0]) == 2.0
    assert F.loss_streak([-1.0, -2.0, 3.0]) == 0.0  # last trade a win
    assert F.loss_streak([-1.0, -1.0, -1.0]) == 3.0


def test_recent_loss_pct_windowed_mean():
    assert F.recent_loss_pct([]) == 0.0
    assert F.recent_loss_pct([-4.0, -6.0], n=5) == -5.0
    # only last n are averaged
    assert F.recent_loss_pct([10.0, -1.0, -1.0], n=2) == -1.0


def test_size_ratio_neutral_when_no_average():
    assert F.size_ratio(100.0, 0.0) == 1.0
    assert F.size_ratio(200.0, 100.0) == 2.0


def test_price_deviation_pct():
    assert F.price_deviation_pct(110.0, 100.0) == pytest.approx(10.0)
    assert F.price_deviation_pct(100.0, 0.0) == 0.0


def test_is_buy_after_pump():
    assert F.is_buy_after_pump("buy", 5.0) == 1.0
    assert F.is_buy_after_pump("BUY", 3.0) == 1.0  # at threshold
    assert F.is_buy_after_pump("sell", 9.0) == 0.0
    assert F.is_buy_after_pump("buy", 1.0) == 0.0


def test_assemble_orders_values_and_fails_loud_on_missing():
    values = {name: float(i) for i, name in enumerate(F.FEATURE_ORDER)}
    assert F.assemble(values) == [float(i) for i in range(9)]
    with pytest.raises(KeyError):
        F.assemble({"trade_frequency_1h": 1.0})

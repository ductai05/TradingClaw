"""Statistical baselines for the PA4 comparison.

Two dead-simple detectors the Isolation Forest must beat to justify itself:

* :class:`ZScoreBaseline` — flags a row if any single feature is > ``threshold``
  standard deviations from the training mean.
* :func:`rule_baseline` — a hand-tuned threshold on two features, the naive
  "just write some if-statements" approach the IF is meant to outperform.

Both are fit on the same NORMAL-only training set as the Isolation Forest and
use the sklearn ``-1 = anomaly / 1 = normal`` convention so the notebook can
score all three models with identical code.
"""

from __future__ import annotations

import numpy as np

from src.ml.features import FEATURE_ORDER


class ZScoreBaseline:
    """Per-feature Z-score anomaly detector (PA4 baseline 2)."""

    def __init__(self, threshold: float = 3.0) -> None:
        self.threshold = threshold
        self.mean_: np.ndarray | None = None
        self.std_: np.ndarray | None = None

    def fit(self, X: np.ndarray) -> "ZScoreBaseline":
        X = np.asarray(X, dtype=float)
        self.mean_ = X.mean(axis=0)
        self.std_ = X.std(axis=0) + 1e-9  # guard against zero-variance columns
        return self

    def _abs_z(self, X: np.ndarray) -> np.ndarray:
        if self.mean_ is None or self.std_ is None:
            raise RuntimeError("ZScoreBaseline must be fit before use")
        return np.abs((np.asarray(X, dtype=float) - self.mean_) / self.std_)

    def predict(self, X: np.ndarray) -> np.ndarray:
        """-1 for anomaly, 1 for normal (sklearn convention)."""
        z = self._abs_z(X)
        return np.where(z.max(axis=1) > self.threshold, -1, 1)

    def score_samples(self, X: np.ndarray) -> np.ndarray:
        """Lower = more anomalous, mirroring ``decision_function`` sign."""
        z = self._abs_z(X)
        return -z.max(axis=1)


def rule_baseline(X: np.ndarray) -> np.ndarray:
    """Hand-tuned threshold detector (PA4 baseline 1).

    Flags a row anomalous when it overtrades or is deep into a loss streak:
    ``trade_frequency_1h > 8 OR loss_streak_count > 3``. Returns the sklearn
    ``-1/1`` convention. This is the "naive rules" column PA4 shows the IF beats.
    """
    X = np.asarray(X, dtype=float)
    freq = X[:, FEATURE_ORDER.index("trade_frequency_1h")]
    streak = X[:, FEATURE_ORDER.index("loss_streak_count")]
    flagged = (freq > 8.0) | (streak > 3.0)
    return np.where(flagged, -1, 1)

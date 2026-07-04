"""Train the RiskGuard Isolation Forest locally and export the joblib artifact.

Static-weight design (design doc §3.2): the model is fit *once* on the dev
machine and shipped as ``isolation_forest.joblib``; production only ever calls
``.predict()`` / ``.decision_function()``. There is no retrain path in prod.

Fits on the NORMAL-class rows only (unsupervised), mirroring exactly what the
evaluation notebook does, so both paths produce a byte-identical model given
``random_state=42``.

Run locally (``conda activate DeepML``)::

    python -m src.ml.train_isolation_forest

Then deliver the artifact to the ML service via
``POST /models/upload-isolation-forest`` (bruno 06_Upload_Isolation_Forest.bru).
"""

from __future__ import annotations

import hashlib
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import IsolationForest

from src.ml.features import FEATURE_ORDER

SEED = 42
N_ESTIMATORS = 200
CONTAMINATION = 0.05

REPO_ROOT = Path(__file__).resolve().parents[2]
DATA_CSV = REPO_ROOT / "data" / "synthetic_behavior.csv"
OUTPUT_JOBLIB = REPO_ROOT / "src" / "models" / "isolation_forest.joblib"


def train() -> tuple[IsolationForest, str]:
    df = pd.read_csv(DATA_CSV)
    normal = df[df["label"] == 0]
    X_normal = normal[FEATURE_ORDER].to_numpy(dtype=float)

    model = IsolationForest(
        n_estimators=N_ESTIMATORS,
        contamination=CONTAMINATION,
        random_state=SEED,
    )
    model.fit(X_normal)

    OUTPUT_JOBLIB.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, OUTPUT_JOBLIB)
    digest = _sha256(OUTPUT_JOBLIB)
    return model, digest


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    h.update(path.read_bytes())
    return h.hexdigest()


def main() -> None:
    model, digest = train()
    print(f"Fit IsolationForest on {model.n_estimators} trees -> {OUTPUT_JOBLIB}")
    print(f"sha256: {digest}")


if __name__ == "__main__":
    main()

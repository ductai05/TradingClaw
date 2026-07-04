"""Machine-learning assets for TradingClaw.

This package holds the *training / evaluation* side of the Isolation Forest
behavioral anomaly detector. The only module that backend runtime code may
import is :mod:`src.ml.features` — it is deliberately numpy-free so the backend
CI (which does not install ``requirements-ml.txt``) stays green.
"""

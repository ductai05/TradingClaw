"""Repository hygiene checks for inactive provider references and secrets."""

from __future__ import annotations

import re
from pathlib import Path


FORBIDDEN_PROVIDER_PATTERN = re.compile(
    "|".join(
        [
            "VN" + "Direct",
            "vn" + "direct",
            "vn" + "direct_client",
            "VN" + "DirectClient",
            "provider_" + "retired",
            "retired " + "provider",
        ]
    )
)
SECRET_PATTERN = re.compile(
    r"(?i)(api[_-]?key|secret[_-]?key|jwt|token)\s*[:=]\s*['\"]?[A-Za-z0-9_-]{24,}"
)
ML_SERVICE_SECRET_ASSIGNMENT_PATTERN = re.compile(
    r"(?i)TRADINGCLAW_ML_API_KEY\s*=\s*(?!<)[A-Za-z0-9_-]+"
)
FRONTEND_ML_SECRET_PATTERN = re.compile(
    r"(?i)VITE_.*ML.*(API[_-]?KEY|SECRET|TOKEN|BASE[_-]?URL|SERVICE[_-]?URL)"
)
FRONTEND_LLM_DIRECT_CONFIG_PATTERN = re.compile(
    r"(?i)VITE_.*(GEMINI|LLM|OPENAI|OPENROUTER|GROQ).*(API[_-]?KEY|SECRET|TOKEN|MODEL|BASE[_-]?URL)"
)

NEGATIVE_TEST_ALLOWLIST = {
    Path("src/apps/tests/api/test_market_data_routes.py"),
    Path("src/apps/tests/services/test_credential_service.py"),
    Path("src/apps/tests/security/test_secret_hygiene.py"),
    Path("src/apps/tests/api/test_credential_routes.py"),
}


def _files(*roots: str) -> list[Path]:
    collected: list[Path] = []
    for root in roots:
        path = Path(root)
        if path.is_file():
            collected.append(path)
        elif path.exists():
            collected.extend(p for p in path.rglob("*") if p.is_file())
    return collected


def test_no_retired_provider_references_on_active_surfaces():
    offenders: list[str] = []
    for path in _files("src/apps", "docs/backend", "bruno", ".env.example"):
        if path in NEGATIVE_TEST_ALLOWLIST:
            continue
        if path.suffix.lower() not in {".py", ".md", ".bru", ".example"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        if FORBIDDEN_PROVIDER_PATTERN.search(text):
            offenders.append(path.as_posix())
    assert offenders == []


def test_no_raw_secret_values_in_active_artifacts():
    offenders: list[str] = []
    for path in _files("src/apps", "docs/backend", "bruno", ".env.example", "src/db"):
        if path.suffix.lower() not in {".py", ".md", ".bru", ".example", ".sql"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        if SECRET_PATTERN.search(text):
            offenders.append(path.as_posix())
    assert offenders == []


def test_no_frontend_ml_service_secret_or_direct_service_config():
    offenders: list[str] = []
    for path in _files("src/web/src", "src/web/.env.example", ".env.example"):
        if path.suffix.lower() not in {".ts", ".tsx", ".js", ".jsx", ".md", ".example"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        if FRONTEND_ML_SECRET_PATTERN.search(text):
            offenders.append(path.as_posix())
    assert offenders == []


def test_no_frontend_llm_secret_or_direct_gemini_config():
    offenders: list[str] = []
    for path in _files("src/web/src", "src/web/.env.example", ".env.example"):
        if path.suffix.lower() not in {".ts", ".tsx", ".js", ".jsx", ".md", ".example"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        if FRONTEND_LLM_DIRECT_CONFIG_PATTERN.search(text):
            offenders.append(path.as_posix())
    assert offenders == []


def test_ml_service_docs_use_placeholder_api_key_values():
    offenders: list[str] = []
    for path in _files("docs/backend/deployment/ml-service-deployment.md"):
        text = path.read_text(encoding="utf-8", errors="ignore")
        if ML_SERVICE_SECRET_ASSIGNMENT_PATTERN.search(text):
            offenders.append(path.as_posix())
    assert offenders == []

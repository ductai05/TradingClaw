"""Exchange connector error hierarchy (Phase 2).

These exceptions are raised by connectors and propagate through the
service layer to route handlers which translate them into HTTP status codes.
"""

from __future__ import annotations


class ProviderNotFound(Exception):
    """Raised when a provider name has no registered connector (→ 404)."""

    def __init__(self, provider: str) -> None:
        self.provider = provider
        super().__init__(f"Provider '{provider}' not found")


class SymbolNotFound(Exception):
    """Raised when the requested symbol does not exist on the exchange (→ 404)."""

    def __init__(self, symbol: str, provider: str) -> None:
        self.symbol = symbol
        self.provider = provider
        super().__init__(f"Symbol '{symbol}' not found on {provider}")


class NotSupported(Exception):
    """Raised when a provider does not support the requested operation (→ 501)."""

    def __init__(self, provider: str, operation: str) -> None:
        self.provider = provider
        self.operation = operation
        super().__init__(f"Provider '{provider}' does not support {operation}")


class ProviderUnavailable(Exception):
    """Raised when an exchange is unreachable after retries (→ 503)."""

    def __init__(self, provider: str) -> None:
        self.provider = provider
        super().__init__(f"Provider '{provider}' is unavailable")

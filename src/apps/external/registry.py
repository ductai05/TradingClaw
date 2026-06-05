"""Connector registry — maps provider names to exchange client instances."""

from __future__ import annotations

from src.apps.external.errors import ProviderNotFound
from src.apps.external.interface import IExchangeClient


class ConnectorRegistry:
    """Thread-safe registry mapping provider names to ``IExchangeClient`` instances."""

    def __init__(self) -> None:
        self._clients: dict[str, IExchangeClient] = {}

    def register(self, provider: str, client: IExchangeClient) -> None:
        """Register an exchange client under *provider* (lowercase)."""
        self._clients[provider.lower()] = client

    def get(self, provider: str) -> IExchangeClient:
        """Return the client for *provider*, or raise ``ProviderNotFound``."""
        try:
            return self._clients[provider.lower()]
        except KeyError:
            raise ProviderNotFound(provider)

    def providers(self) -> list[str]:
        """Return a sorted list of registered provider names."""
        return sorted(self._clients)

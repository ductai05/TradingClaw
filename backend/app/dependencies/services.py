from __future__ import annotations

import hmac

from fastapi import Depends, Header, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.encryption import CredentialEncryptor, EncryptionError
from app.repositories.agent_results import AgentResultRepository
from app.repositories.base import get_supabase_client
from app.repositories.credentials import ExchangeCredentialRepository
from app.repositories.llm_usage import LLMUsageRepository
from app.repositories.orders import OrderRepository
from app.repositories.profiles import UserProfileRepository
from app.repositories.smart_orders import SmartOrderEventRepository, SmartOrderRepository
from app.services.agent_results import AgentResultService
from app.services.credentials import ExchangeCredentialService
from app.services.llm_usage import LLMUsageService
from app.services.market_data import MarketDataService
from app.services.orders import OrderService
from app.services.profiles import UserProfileService
from app.services.smart_orders import SmartOrderService


def get_profile_service(client=Depends(get_supabase_client)) -> UserProfileService:
    return UserProfileService(UserProfileRepository(client))


def get_exchange_credential_service(
    settings: Settings = Depends(get_settings),
    client=Depends(get_supabase_client),
) -> ExchangeCredentialService:
    if not settings.credential_encryption_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="CREDENTIAL_ENCRYPTION_KEY is required.",
        )
    try:
        encryptor = CredentialEncryptor(settings.credential_encryption_key)
    except EncryptionError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    return ExchangeCredentialService(ExchangeCredentialRepository(client), encryptor)


def get_market_data_service(settings: Settings = Depends(get_settings)) -> MarketDataService:
    return MarketDataService(settings=settings)


def get_agent_result_service(client=Depends(get_supabase_client)) -> AgentResultService:
    return AgentResultService(AgentResultRepository(client))


def get_smart_order_service(client=Depends(get_supabase_client)) -> SmartOrderService:
    return SmartOrderService(SmartOrderRepository(client), SmartOrderEventRepository(client))


def get_order_service(
    settings: Settings = Depends(get_settings),
    client=Depends(get_supabase_client),
) -> OrderService:
    return OrderService(
        OrderRepository(client),
        UserProfileRepository(client),
        ExchangeCredentialRepository(client),
        settings,
    )


def get_llm_usage_service(
    settings: Settings = Depends(get_settings),
    client=Depends(get_supabase_client),
) -> LLMUsageService:
    return LLMUsageService(LLMUsageRepository(client), settings)


def verify_agent_ingest_api_key(
    settings: Settings = Depends(get_settings),
    x_agent_api_key: str | None = Header(default=None, alias="X-Agent-Api-Key"),
) -> None:
    expected_key = settings.agent_ingest_api_key
    if settings.is_development and not x_agent_api_key:
        return
    if not expected_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Agent ingest API key is not configured.",
        )
    if not x_agent_api_key or not hmac.compare_digest(x_agent_api_key, expected_key):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid agent ingest API key.",
        )

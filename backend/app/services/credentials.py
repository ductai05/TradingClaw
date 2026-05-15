from __future__ import annotations

from uuid import UUID

from app.core.encryption import CredentialEncryptor
from app.repositories.credentials import ExchangeCredentialRepository
from app.schemas.credentials import ExchangeCredentialSave, ExchangeName
from app.services.exceptions import ResourceNotFoundError


class ExchangeCredentialService:
    def __init__(
        self,
        repository: ExchangeCredentialRepository,
        encryptor: CredentialEncryptor,
    ) -> None:
        self._repository = repository
        self._encryptor = encryptor

    def list_credentials(self, user_id: UUID) -> list[dict]:
        return self._repository.list_by_user_id(str(user_id))

    def save_credential(
        self,
        user_id: UUID,
        exchange_name: ExchangeName,
        payload: ExchangeCredentialSave,
    ) -> dict:
        # TODO: Validate exchange-side withdrawal permissions before enabling trading actions.
        data = {
            "user_id": str(user_id),
            "exchange_name": exchange_name.value,
            "encrypted_api_key": self._encryptor.encrypt(payload.api_key.get_secret_value()),
            "encrypted_secret_key": self._encryptor.encrypt(payload.secret_key.get_secret_value()),
            "key_label": payload.key_label,
        }
        return self._repository.upsert(data)

    def delete_credential(self, user_id: UUID, exchange_name: ExchangeName) -> None:
        deleted = self._repository.delete_by_user_and_exchange(str(user_id), exchange_name.value)
        if not deleted:
            raise ResourceNotFoundError("Exchange credential not found.")

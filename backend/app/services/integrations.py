from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.crypto import decrypt_str
from app.db.models import IntegrationKey, User


def get_provider_key(db: Session, *, owner: User, provider: str) -> str | None:
    row = db.scalar(select(IntegrationKey).where(IntegrationKey.owner_id == owner.id, IntegrationKey.provider == provider, IntegrationKey.is_active == True))  # noqa: E712
    if row:
        try:
            return decrypt_str(row.encrypted_value)
        except Exception:
            return None
    if provider == "hunter":
        return settings.hunter_api_key
    return None


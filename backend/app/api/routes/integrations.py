from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.schemas import IntegrationKeyIn, IntegrationKeyOut, UserOut, UserUpdate
from app.core.crypto import encrypt_str
from app.db.models import IntegrationKey, User
from app.db.session import get_db


router = APIRouter()


@router.get("/me", response_model=UserOut)
def get_settings(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut(id=current_user.id, email=current_user.email, daily_outreach_limit=current_user.daily_outreach_limit)


@router.patch("/me", response_model=UserOut)
def update_settings(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    current_user.daily_outreach_limit = payload.daily_outreach_limit
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return UserOut(id=current_user.id, email=current_user.email, daily_outreach_limit=current_user.daily_outreach_limit)


@router.get("", response_model=list[IntegrationKeyOut])
def list_integration_keys(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[IntegrationKeyOut]:
    keys = db.scalars(select(IntegrationKey).where(IntegrationKey.owner_id == current_user.id).order_by(IntegrationKey.created_at.desc())).all()
    return [IntegrationKeyOut(provider=k.provider, is_active=k.is_active, created_at=k.created_at) for k in keys]


@router.post("", response_model=IntegrationKeyOut, status_code=status.HTTP_201_CREATED)
def set_integration_key(
    payload: IntegrationKeyIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> IntegrationKeyOut:
    existing = db.scalar(
        select(IntegrationKey).where(IntegrationKey.owner_id == current_user.id, IntegrationKey.provider == payload.provider)
    )
    if existing:
        existing.encrypted_value = encrypt_str(payload.value)
        existing.is_active = True
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return IntegrationKeyOut(provider=existing.provider, is_active=existing.is_active, created_at=existing.created_at)

    k = IntegrationKey(owner_id=current_user.id, provider=payload.provider, encrypted_value=encrypt_str(payload.value), is_active=True)
    db.add(k)
    db.commit()
    db.refresh(k)
    return IntegrationKeyOut(provider=k.provider, is_active=k.is_active, created_at=k.created_at)


@router.delete("/{provider}", status_code=status.HTTP_204_NO_CONTENT)
def delete_integration_key(
    provider: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    existing = db.scalar(select(IntegrationKey).where(IntegrationKey.owner_id == current_user.id, IntegrationKey.provider == provider))
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Integration key not found")
    db.delete(existing)
    db.commit()
    return None


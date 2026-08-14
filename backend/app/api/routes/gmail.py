"""Gmail OAuth and send email endpoints."""

from __future__ import annotations

import base64
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy import select

from app.core.config import settings
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import IntegrationKey, User
from app.db.session import get_db
from app.services.gmail import (
    encrypt_tokens,
    exchange_code_for_tokens,
    get_authorization_url,
    send_email as gmail_send,
    tokens_from_stored,
)

router = APIRouter()


def get_gmail_tokens(db: Session, owner_id: int) -> str | None:
    row = db.scalar(
        select(IntegrationKey).where(
            IntegrationKey.owner_id == owner_id,
            IntegrationKey.provider == "gmail_tokens",
            IntegrationKey.is_active == True,
        )
    )
    return row.encrypted_value if row else None


@router.get("/authorize")
def gmail_authorize(
    current_user: User = Depends(get_current_user),
) -> dict:
    """Return the Gmail OAuth authorization URL. Frontend redirects user there."""
    state = base64.urlsafe_b64encode(str(current_user.id).encode()).decode().rstrip("=")
    url = get_authorization_url(state)
    if not url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gmail integration not configured (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)",
        )
    return {"authorization_url": url}


@router.get("/callback")
def gmail_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: Session = Depends(get_db),
):
    """OAuth callback. Exchanges code for tokens and stores them. Redirects to frontend."""
    base = settings.frontend_url.rstrip("/")
    if error:
        return RedirectResponse(url=f"{base}/app/settings?gmail_error=" + error, status_code=302)
    if not code or not state:
        return RedirectResponse(url=f"{base}/app/settings?gmail_error=missing_params", status_code=302)

    try:
        user_id = int(base64.urlsafe_b64decode(state + "==").decode())
    except Exception:
        return RedirectResponse(url=f"{base}/app/settings?gmail_error=invalid_state", status_code=302)

    tokens = exchange_code_for_tokens(code)
    if not tokens:
        return RedirectResponse(url=f"{base}/app/settings?gmail_error=exchange_failed", status_code=302)

    existing = db.scalar(
        select(IntegrationKey).where(
            IntegrationKey.owner_id == user_id,
            IntegrationKey.provider == "gmail_tokens",
        )
    )
    if existing:
        existing.encrypted_value = encrypt_tokens(tokens)
        existing.is_active = True
        db.add(existing)
    else:
        db.add(
            IntegrationKey(
                owner_id=user_id,
                provider="gmail_tokens",
                encrypted_value=encrypt_tokens(tokens),
                is_active=True,
            )
        )
    db.commit()

    return RedirectResponse(url=f"{base}/app/settings?gmail_connected=1", status_code=302)


@router.get("/status")
def gmail_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Check if Gmail is connected."""
    tokens = get_gmail_tokens(db, current_user.id)
    return {"connected": bool(tokens and tokens_from_stored(tokens))}


class SendEmailIn(BaseModel):
    prospect_id: int
    subject: str
    body: str


@router.post("/send")
def send_email(
    payload: SendEmailIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Send an email via Gmail to the given prospect."""
    from app.db.models import Prospect

    p = db.get(Prospect, payload.prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")
    if not p.email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Prospect has no email")

    tokens = get_gmail_tokens(db, current_user.id)
    if not tokens:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Gmail not connected. Connect in Settings.",
        )

    ok = gmail_send(tokens, p.email, payload.subject, payload.body)
    if not ok:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Failed to send email")
    return {"sent": True}

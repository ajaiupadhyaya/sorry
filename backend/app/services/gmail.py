"""Gmail API integration for sending emails."""

from __future__ import annotations

import base64
import json
from email.mime.text import MIMEText
from email.utils import formataddr

from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build

from app.core.config import settings
from app.core.crypto import decrypt_str, encrypt_str


def get_gmail_flow() -> Flow | None:
    if not settings.google_client_id or not settings.google_client_secret:
        return None
    return Flow.from_client_config(
        {
            "web": {
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [f"{settings.app_base_url.rstrip('/')}/api/integrations/gmail/callback"],
            }
        },
        scopes=["https://www.googleapis.com/auth/gmail.send", "https://www.googleapis.com/auth/gmail.readonly"],
        redirect_uri=f"{settings.app_base_url.rstrip('/')}/api/integrations/gmail/callback",
    )


def get_authorization_url(state: str) -> str | None:
    flow = get_gmail_flow()
    if not flow:
        return None
    auth_url, _ = flow.authorization_url(access_type="offline", prompt="consent", state=state)
    return auth_url


def exchange_code_for_tokens(code: str) -> dict | None:
    flow = get_gmail_flow()
    if not flow:
        return None
    flow.fetch_token(code=code)
    creds = flow.credentials
    return {
        "refresh_token": creds.refresh_token,
        "token": creds.token,
        "expiry": creds.expiry.isoformat() if creds.expiry else None,
    }


def tokens_from_stored(encrypted_json: str) -> dict | None:
    try:
        raw = decrypt_str(encrypted_json)
        return json.loads(raw)
    except Exception:
        return None


def encrypt_tokens(tokens: dict) -> str:
    return encrypt_str(json.dumps(tokens))


def build_service(encrypted_tokens: str):
    tokens = tokens_from_stored(encrypted_tokens)
    if not tokens or not tokens.get("refresh_token"):
        return None
    creds = Credentials(
        token=tokens.get("token"),
        refresh_token=tokens.get("refresh_token"),
        token_uri="https://oauth2.googleapis.com/token",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret,
        scopes=["https://www.googleapis.com/auth/gmail.send", "https://www.googleapis.com/auth/gmail.readonly"],
    )
    return build("gmail", "v1", credentials=creds)


def send_email(encrypted_tokens: str, to: str, subject: str, body: str, from_name: str = "Smart Outreach") -> bool:
    service = build_service(encrypted_tokens)
    if not service:
        return False
    # Get the authenticated user's email (primary account)
    profile = service.users().getProfile(userId="me").execute()
    from_email = profile.get("emailAddress") or "noreply@localhost"

    msg = MIMEText(body, "plain", "utf-8")
    msg["To"] = to
    msg["From"] = formataddr((from_name, from_email))
    msg["Subject"] = subject

    raw = base64.urlsafe_b64encode(msg.as_string().encode("utf-8")).decode("utf-8").rstrip("=")
    service.users().messages().send(userId="me", body={"raw": raw}).execute()
    return True

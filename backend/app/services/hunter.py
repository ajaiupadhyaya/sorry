from __future__ import annotations

from dataclasses import dataclass

import httpx


@dataclass
class HunterEmailFinderResult:
    email: str | None
    score: int | None
    raw: dict


@dataclass
class HunterEmailVerifierResult:
    status: str | None  # valid/invalid/risky/unknown
    score: int | None
    raw: dict


def hunter_find_email(*, api_key: str, domain: str, first_name: str | None, last_name: str | None, full_name: str | None) -> HunterEmailFinderResult:
    params = {"api_key": api_key, "domain": domain}
    if first_name:
        params["first_name"] = first_name
    if last_name:
        params["last_name"] = last_name
    if full_name and not (first_name or last_name):
        # best-effort split
        parts = [p for p in full_name.split() if p.strip()]
        if len(parts) >= 2:
            params["first_name"] = parts[0]
            params["last_name"] = parts[-1]
        elif len(parts) == 1:
            params["first_name"] = parts[0]

    with httpx.Client(timeout=20) as client:
        resp = client.get("https://api.hunter.io/v2/email-finder", params=params)
        resp.raise_for_status()
        data = resp.json()
        d = data.get("data") or {}
        return HunterEmailFinderResult(
            email=d.get("email"),
            score=d.get("score"),
            raw=data,
        )


def hunter_verify_email(*, api_key: str, email: str) -> HunterEmailVerifierResult:
    with httpx.Client(timeout=20) as client:
        resp = client.get("https://api.hunter.io/v2/email-verifier", params={"api_key": api_key, "email": email})
        resp.raise_for_status()
        data = resp.json()
        d = data.get("data") or {}
        return HunterEmailVerifierResult(
            status=d.get("status"),
            score=d.get("score"),
            raw=data,
        )


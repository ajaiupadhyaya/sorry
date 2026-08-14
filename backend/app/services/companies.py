from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Company, User


def get_or_create_company(
    db: Session,
    *,
    owner: User,
    name: str,
    domain: str | None = None,
    sector: str | None = None,
) -> Company:
    existing = db.scalar(select(Company).where(Company.owner_id == owner.id, Company.name == name))
    if existing:
        # opportunistically fill missing fields
        changed = False
        if domain and not existing.domain:
            existing.domain = domain
            changed = True
        if sector and not existing.sector:
            existing.sector = sector
            changed = True
        if changed:
            db.add(existing)
        return existing

    company = Company(owner_id=owner.id, name=name, domain=domain, sector=sector)
    db.add(company)
    db.flush()  # get id
    return company


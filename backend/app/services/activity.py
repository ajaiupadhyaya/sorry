from __future__ import annotations

from sqlalchemy.orm import Session

from app.db.models import Activity, ActivityType, User


def log_activity(
    db: Session,
    *,
    owner: User,
    type: ActivityType,
    prospect_id: int | None = None,
    detail: str | None = None,
) -> None:
    db.add(Activity(owner_id=owner.id, prospect_id=prospect_id, type=type, detail=detail))


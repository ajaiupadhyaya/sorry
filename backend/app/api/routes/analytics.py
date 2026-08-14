from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.schemas import AnalyticsOut
from app.db.models import Activity, ActivityType, Prospect, ProspectStatus, User
from app.db.session import get_db


router = APIRouter()


@router.get("", response_model=AnalyticsOut)
def get_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalyticsOut:
    total = db.scalar(select(func.count(Prospect.id)).where(Prospect.owner_id == current_user.id)) or 0

    rows = db.execute(
        select(Prospect.status, func.count(Prospect.id))
        .where(Prospect.owner_id == current_user.id)
        .group_by(Prospect.status)
    ).all()
    by_status: dict[ProspectStatus, int] = {status: count for status, count in rows}
    for s in ProspectStatus:
        by_status.setdefault(s, 0)

    now = datetime.now(timezone.utc)
    day_start = datetime(year=now.year, month=now.month, day=now.day, tzinfo=timezone.utc)
    contacted_today = db.scalar(
        select(func.count(Activity.id)).where(
            Activity.owner_id == current_user.id,
            Activity.type == ActivityType.marked_contacted,
            Activity.created_at >= day_start,
        )
    ) or 0

    return AnalyticsOut(
        total_prospects=total,
        by_status=by_status,
        contacted_today=contacted_today,
        daily_limit=current_user.daily_outreach_limit,
    )


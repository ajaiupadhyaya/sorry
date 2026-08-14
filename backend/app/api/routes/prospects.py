from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.schemas import MoveStageIn, ProspectCreate, ProspectOut, ProspectUpdate
from app.db.models import Activity, ActivityType, EmailVerificationStatus, Prospect, ProspectStatus, User
from app.db.session import get_db
from app.services.activity import log_activity
from app.services.companies import get_or_create_company
from app.services.email_patterns import generate_email_patterns
from app.services.hunter import hunter_find_email, hunter_verify_email
from app.services.integrations import get_provider_key
from app.services.tags import str_to_tags, tags_to_str


router = APIRouter()


def _to_out(p: Prospect) -> ProspectOut:
    return ProspectOut(
        id=p.id,
        first_name=p.first_name,
        last_name=p.last_name,
        full_name=p.full_name,
        position=p.position,
        company_name=p.company_name,
        company_domain=p.company_domain,
        sector=p.sector,
        linkedin_url=p.linkedin_url,
        email=p.email,
        email_verification=p.email_verification,
        custom_tags=str_to_tags(p.custom_tags),
        custom_note=p.custom_note,
        status=p.status,
        queue_rank=p.queue_rank,
        last_contacted_at=p.last_contacted_at,
        added_at=p.added_at,
        updated_at=p.updated_at,
    )


@router.get("", response_model=list[ProspectOut])
def list_prospects(
    q: str | None = None,
    status_filter: ProspectStatus | None = Query(default=None, alias="status"),
    sector: str | None = None,
    company: str | None = None,
    limit: int = Query(default=200, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProspectOut]:
    stmt = select(Prospect).where(Prospect.owner_id == current_user.id)
    if status_filter:
        stmt = stmt.where(Prospect.status == status_filter)
    if sector:
        stmt = stmt.where(Prospect.sector.ilike(f"%{sector}%"))
    if company:
        stmt = stmt.where(Prospect.company_name.ilike(f"%{company}%"))
    if q:
        like = f"%{q}%"
        stmt = stmt.where(
            or_(
                Prospect.full_name.ilike(like),
                Prospect.position.ilike(like),
                Prospect.company_name.ilike(like),
                Prospect.email.ilike(like),
                Prospect.linkedin_url.ilike(like),
            )
        )
    stmt = stmt.order_by(Prospect.status.asc(), Prospect.queue_rank.asc(), desc(Prospect.added_at)).limit(limit)
    prospects = db.scalars(stmt).all()
    return [_to_out(p) for p in prospects]


@router.post("", response_model=ProspectOut, status_code=status.HTTP_201_CREATED)
def create_prospect(
    payload: ProspectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProspectOut:
    # duplicate guard (best-effort)
    if payload.linkedin_url:
        existing = db.scalar(
            select(Prospect).where(
                Prospect.owner_id == current_user.id,
                Prospect.linkedin_url == payload.linkedin_url,
            )
        )
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Prospect already exists (linkedin_url)")
    if payload.email:
        existing_email = db.scalar(
            select(Prospect).where(
                Prospect.owner_id == current_user.id,
                Prospect.email == str(payload.email),
            )
        )
        if existing_email:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Prospect already exists (email)")

    company = get_or_create_company(
        db,
        owner=current_user,
        name=payload.company_name,
        domain=payload.company_domain,
        sector=payload.sector,
    )

    p = Prospect(
        owner_id=current_user.id,
        company_id=company.id,
        first_name=payload.first_name,
        last_name=payload.last_name,
        full_name=payload.full_name,
        position=payload.position,
        company_name=payload.company_name,
        company_domain=payload.company_domain,
        sector=payload.sector,
        linkedin_url=payload.linkedin_url,
        email=str(payload.email) if payload.email else None,
        custom_tags=tags_to_str(payload.custom_tags),
        custom_note=payload.custom_note,
        status=payload.status,
        queue_rank=0,
    )
    db.add(p)
    db.flush()
    log_activity(db, owner=current_user, type=ActivityType.prospect_created, prospect_id=p.id)
    db.commit()
    db.refresh(p)
    return _to_out(p)


@router.patch("/{prospect_id}", response_model=ProspectOut)
def update_prospect(
    prospect_id: int,
    payload: ProspectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProspectOut:
    p = db.get(Prospect, prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")

    data = payload.model_dump(exclude_unset=True)
    if "custom_tags" in data:
        p.custom_tags = tags_to_str(data.pop("custom_tags") or [])
    for k, v in data.items():
        setattr(p, k, v)

    if payload.company_name or payload.company_domain or payload.sector:
        company = get_or_create_company(
            db,
            owner=current_user,
            name=p.company_name,
            domain=p.company_domain,
            sector=p.sector,
        )
        p.company_id = company.id

    db.add(p)
    log_activity(db, owner=current_user, type=ActivityType.prospect_updated, prospect_id=p.id)
    db.commit()
    db.refresh(p)
    return _to_out(p)


@router.post("/{prospect_id}/move-stage", response_model=ProspectOut)
def move_stage(
    prospect_id: int,
    payload: MoveStageIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProspectOut:
    p = db.get(Prospect, prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")

    old = p.status
    p.status = payload.status
    db.add(p)
    log_activity(db, owner=current_user, type=ActivityType.stage_moved, prospect_id=p.id, detail=f"{old.value} -> {p.status.value}")
    db.commit()
    db.refresh(p)
    return _to_out(p)


@router.post("/{prospect_id}/mark-contacted", response_model=ProspectOut)
def mark_contacted(
    prospect_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProspectOut:
    p = db.get(Prospect, prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")

    # enforce daily outreach limit for "contacted" actions
    now = datetime.now(timezone.utc)
    day_start = datetime(year=now.year, month=now.month, day=now.day, tzinfo=timezone.utc)
    contacted_today = db.scalar(
        select(func.count(Activity.id)).where(
            Activity.owner_id == current_user.id,
            Activity.type == ActivityType.marked_contacted,
            Activity.created_at >= day_start,
        )
    )
    if contacted_today is None:
        contacted_today = 0
    if contacted_today >= current_user.daily_outreach_limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Daily outreach limit reached",
        )

    p.last_contacted_at = now
    if p.status in (ProspectStatus.prospects, ProspectStatus.outreach_queue):
        p.status = ProspectStatus.contacted
    db.add(p)
    log_activity(db, owner=current_user, type=ActivityType.marked_contacted, prospect_id=p.id)
    db.commit()
    db.refresh(p)
    return _to_out(p)


@router.post("/{prospect_id}/note", response_model=ProspectOut)
def add_note(
    prospect_id: int,
    note: str = Query(..., min_length=1),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProspectOut:
    p = db.get(Prospect, prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")

    existing = (p.custom_note or "").strip()
    combined = (existing + "\n" if existing else "") + note.strip()
    p.custom_note = combined
    db.add(p)
    log_activity(db, owner=current_user, type=ActivityType.note_added, prospect_id=p.id)
    db.commit()
    db.refresh(p)
    return _to_out(p)


@router.delete("/{prospect_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prospect(
    prospect_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    p = db.get(Prospect, prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")
    db.delete(p)
    db.commit()
    return None


def _map_hunter_verification(status_str: str | None) -> EmailVerificationStatus:
    if not status_str:
        return EmailVerificationStatus.unknown
    s = status_str.lower().strip()
    if s == "valid":
        return EmailVerificationStatus.valid
    if s == "invalid":
        return EmailVerificationStatus.invalid
    if s == "risky":
        return EmailVerificationStatus.risky
    return EmailVerificationStatus.unknown


@router.post("/{prospect_id}/find-email", response_model=ProspectOut)
def find_email(
    prospect_id: int,
    verify: bool = True,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProspectOut:
    p = db.get(Prospect, prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")

    api_key = get_provider_key(db, owner=current_user, provider="hunter")
    if not api_key:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Hunter API key not configured")
    if not p.company_domain:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing company_domain for this prospect")

    res = hunter_find_email(
        api_key=api_key,
        domain=p.company_domain,
        first_name=p.first_name,
        last_name=p.last_name,
        full_name=p.full_name,
    )
    if res.email:
        p.email = res.email
        p.email_verification = EmailVerificationStatus.unknown
        db.add(p)
        log_activity(db, owner=current_user, type=ActivityType.email_found, prospect_id=p.id, detail=f"score={res.score}")

        if verify:
            vr = hunter_verify_email(api_key=api_key, email=res.email)
            p.email_verification = _map_hunter_verification(vr.status)
            db.add(p)
            log_activity(db, owner=current_user, type=ActivityType.email_verified, prospect_id=p.id, detail=f"{vr.status} score={vr.score}")

        db.commit()
        db.refresh(p)
        return _to_out(p)

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No email found")


@router.post("/{prospect_id}/verify-email", response_model=ProspectOut)
def verify_email(
    prospect_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProspectOut:
    p = db.get(Prospect, prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")
    if not p.email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Prospect has no email to verify")

    api_key = get_provider_key(db, owner=current_user, provider="hunter")
    if not api_key:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Hunter API key not configured")

    vr = hunter_verify_email(api_key=api_key, email=p.email)
    p.email_verification = _map_hunter_verification(vr.status)
    db.add(p)
    log_activity(db, owner=current_user, type=ActivityType.email_verified, prospect_id=p.id, detail=f"{vr.status} score={vr.score}")
    db.commit()
    db.refresh(p)
    return _to_out(p)


@router.get("/{prospect_id}/email-patterns")
def email_patterns(
    prospect_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, list[str]]:
    p = db.get(Prospect, prospect_id)
    if not p or p.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prospect not found")
    if not p.company_domain:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing company_domain for this prospect")
    patterns = generate_email_patterns(
        first_name=p.first_name,
        last_name=p.last_name,
        full_name=p.full_name,
        domain=p.company_domain,
    )
    return {"patterns": patterns}


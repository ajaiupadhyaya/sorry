from __future__ import annotations

import csv
import io
from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from sqlalchemy import select

from app.api.deps import get_current_user
from app.db.models import ActivityType, Prospect, ProspectStatus, User
from app.db.session import get_db
from app.services.activity import log_activity
from app.services.companies import get_or_create_company
from app.services.tags import tags_to_str


router = APIRouter()


@router.post("/csv", status_code=status.HTTP_201_CREATED)
def import_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please upload a .csv file")

    raw = file.file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("latin-1")

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="CSV has no header row")

    created = 0
    skipped = 0
    errors: list[str] = []

    # Column mapping supports: generic CSV, Sales Navigator (Title, Company, Sales Navigator URL, etc.)
    def _get(row: dict, *keys: str, default: str = "") -> str:
        for k in keys:
            v = row.get(k)
            if v is not None and str(v).strip():
                return str(v).strip()
        return default

    for idx, row in enumerate(reader, start=2):  # header is line 1
        try:
            company_name = _get(row, "company", "Company", "company_name")
            if not company_name:
                skipped += 1
                continue

            sector = _get(row, "sector", "Sector", "Location") or None
            desired_role = _get(row, "desired_role", "position", "Title", "Job Title") or None
            linkedin_url = (
                _get(row, "linkedin_url", "linkedin", "LinkedIn Profile Url", "Sales Navigator URL", "LinkedIn Profile URL")
                or None
            )

            full_name = _get(row, "full_name", "name", "Full Name") or None
            first_name = _get(row, "first_name", "First Name") or None
            last_name = _get(row, "last_name", "Last Name") or None

            email = _get(row, "email", "Email", "Email Address") or None
            company_domain = _get(row, "company_domain", "domain", "Company Domain") or None

            tags_raw = _get(row, "custom_tags", "tags")
            tags = [t.strip() for t in tags_raw.split(",") if t.strip()] if tags_raw else []

            # de-dupe by linkedin_url/email when present
            if linkedin_url:
                existing = db.scalar(select(Prospect).where(Prospect.owner_id == current_user.id, Prospect.linkedin_url == linkedin_url))
                if existing:
                    skipped += 1
                    continue
            if email:
                existing_email = db.scalar(select(Prospect).where(Prospect.owner_id == current_user.id, Prospect.email == email))
                if existing_email:
                    skipped += 1
                    continue

            company = get_or_create_company(db, owner=current_user, name=company_name, domain=company_domain, sector=sector)

            p = Prospect(
                owner_id=current_user.id,
                company_id=company.id,
                company_name=company_name,
                company_domain=company_domain,
                sector=sector,
                position=desired_role,
                linkedin_url=linkedin_url,
                full_name=full_name,
                first_name=first_name,
                last_name=last_name,
                email=email,
                custom_tags=tags_to_str(tags),
                status=ProspectStatus.prospects,
            )
            db.add(p)
            db.flush()
            log_activity(db, owner=current_user, type=ActivityType.prospect_created, prospect_id=p.id, detail="import_csv")
            created += 1
        except Exception as e:  # keep importing
            errors.append(f"Line {idx}: {e}")

    db.commit()
    return {"created": created, "skipped": skipped, "errors": errors, "columns": reader.fieldnames}


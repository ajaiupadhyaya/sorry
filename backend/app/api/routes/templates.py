from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.schemas import TemplateCreate, TemplateOut, TemplateUpdate
from app.db.models import Template, User
from app.db.session import get_db


router = APIRouter()


def _to_out(t: Template) -> TemplateOut:
    return TemplateOut(
        id=t.id,
        title=t.title,
        category=t.category,
        content=t.content,
        created_at=t.created_at,
        updated_at=t.updated_at,
    )


@router.get("", response_model=list[TemplateOut])
def list_templates(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TemplateOut]:
    templates = db.scalars(select(Template).where(Template.owner_id == current_user.id).order_by(Template.updated_at.desc())).all()
    return [_to_out(t) for t in templates]


@router.post("", response_model=TemplateOut, status_code=status.HTTP_201_CREATED)
def create_template(
    payload: TemplateCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TemplateOut:
    t = Template(owner_id=current_user.id, title=payload.title, category=payload.category, content=payload.content)
    db.add(t)
    db.commit()
    db.refresh(t)
    return _to_out(t)


@router.patch("/{template_id}", response_model=TemplateOut)
def update_template(
    template_id: int,
    payload: TemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TemplateOut:
    t = db.get(Template, template_id)
    if not t or t.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(t, k, v)
    db.add(t)
    db.commit()
    db.refresh(t)
    return _to_out(t)


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    t = db.get(Template, template_id)
    if not t or t.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")
    db.delete(t)
    db.commit()
    return None


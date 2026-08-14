from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field

from app.db.models import EmailVerificationStatus, ProspectStatus, TemplateCategory


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=200)


class UserOut(BaseModel):
    id: int
    email: EmailStr
    daily_outreach_limit: int


class UserUpdate(BaseModel):
    daily_outreach_limit: int = Field(ge=1, le=500)


class CompanyOut(BaseModel):
    id: int
    name: str
    domain: str | None = None
    sector: str | None = None


class ProspectBase(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    full_name: str | None = None
    position: str | None = None

    company_name: str
    company_domain: str | None = None
    sector: str | None = None

    linkedin_url: str | None = None
    email: EmailStr | None = None
    custom_tags: list[str] = Field(default_factory=list)
    custom_note: str | None = None


class ProspectCreate(ProspectBase):
    status: ProspectStatus = ProspectStatus.prospects


class ProspectUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    full_name: str | None = None
    position: str | None = None

    company_name: str | None = None
    company_domain: str | None = None
    sector: str | None = None

    linkedin_url: str | None = None
    email: EmailStr | None = None
    email_verification: EmailVerificationStatus | None = None
    custom_tags: list[str] | None = None
    custom_note: str | None = None

    status: ProspectStatus | None = None
    queue_rank: int | None = None
    last_contacted_at: datetime | None = None


class ProspectOut(ProspectBase):
    id: int
    status: ProspectStatus
    email_verification: EmailVerificationStatus
    queue_rank: int
    last_contacted_at: datetime | None = None
    added_at: datetime
    updated_at: datetime


class MoveStageIn(BaseModel):
    status: ProspectStatus


class TemplateBase(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    category: TemplateCategory
    content: str = Field(min_length=1)


class TemplateCreate(TemplateBase):
    pass


class TemplateUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    category: TemplateCategory | None = None
    content: str | None = Field(default=None, min_length=1)


class TemplateOut(TemplateBase):
    id: int
    created_at: datetime
    updated_at: datetime


class AnalyticsOut(BaseModel):
    total_prospects: int
    by_status: dict[ProspectStatus, int]
    contacted_today: int
    daily_limit: int


class IntegrationKeyIn(BaseModel):
    provider: Literal["hunter", "apollo", "clearbit", "gmail", "anthropic"]
    value: str


class IntegrationKeyOut(BaseModel):
    provider: str
    is_active: bool
    created_at: datetime


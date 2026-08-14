from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class ProspectStatus(str, enum.Enum):
    prospects = "prospects"
    outreach_queue = "outreach_queue"
    contacted = "contacted"
    connected = "connected"
    in_conversation = "in_conversation"
    qualified = "qualified"
    unqualified = "unqualified"
    dead = "dead"


class EmailVerificationStatus(str, enum.Enum):
    unknown = "unknown"
    valid = "valid"
    invalid = "invalid"
    risky = "risky"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    daily_outreach_limit: Mapped[int] = mapped_column(Integer, default=20, nullable=False)

    prospects: Mapped[list["Prospect"]] = relationship(back_populates="owner", cascade="all, delete-orphan")
    templates: Mapped[list["Template"]] = relationship(back_populates="owner", cascade="all, delete-orphan")
    activities: Mapped[list["Activity"]] = relationship(back_populates="owner", cascade="all, delete-orphan")


class Company(Base):
    __tablename__ = "companies"
    __table_args__ = (UniqueConstraint("owner_id", "name", name="uq_company_owner_name"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    domain: Mapped[str | None] = mapped_column(String(255), nullable=True)
    sector: Mapped[str | None] = mapped_column(String(120), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    prospects: Mapped[list["Prospect"]] = relationship(back_populates="company")


class Prospect(Base):
    __tablename__ = "prospects"
    __table_args__ = (
        UniqueConstraint("owner_id", "linkedin_url", name="uq_prospect_owner_linkedin"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    company_id: Mapped[int | None] = mapped_column(ForeignKey("companies.id", ondelete="SET NULL"), index=True)

    first_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    last_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    full_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    position: Mapped[str | None] = mapped_column(String(255), nullable=True)

    company_name: Mapped[str] = mapped_column(String(255), nullable=False)
    company_domain: Mapped[str | None] = mapped_column(String(255), nullable=True)
    sector: Mapped[str | None] = mapped_column(String(120), nullable=True)

    linkedin_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    email: Mapped[str | None] = mapped_column(String(320), nullable=True)
    email_verification: Mapped[EmailVerificationStatus] = mapped_column(
        Enum(EmailVerificationStatus, name="email_verification_status"),
        default=EmailVerificationStatus.unknown,
        nullable=False,
    )

    custom_tags: Mapped[str | None] = mapped_column(Text, nullable=True)  # comma-separated for MVP
    custom_note: Mapped[str | None] = mapped_column(Text, nullable=True)

    status: Mapped[ProspectStatus] = mapped_column(
        Enum(ProspectStatus, name="prospect_status"),
        default=ProspectStatus.prospects,
        nullable=False,
        index=True,
    )

    queue_rank: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)
    last_contacted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    added_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    owner: Mapped["User"] = relationship(back_populates="prospects")
    company: Mapped["Company"] = relationship(back_populates="prospects")
    activities: Mapped[list["Activity"]] = relationship(back_populates="prospect", cascade="all, delete-orphan")


class TemplateCategory(str, enum.Enum):
    linkedin_connect = "linkedin_connect"
    linkedin_followup = "linkedin_followup"
    email_initial = "email_initial"
    email_followup = "email_followup"


class Template(Base):
    __tablename__ = "templates"
    __table_args__ = (UniqueConstraint("owner_id", "title", name="uq_template_owner_title"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)

    title: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[TemplateCategory] = mapped_column(Enum(TemplateCategory, name="template_category"), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    owner: Mapped["User"] = relationship(back_populates="templates")


class ActivityType(str, enum.Enum):
    prospect_created = "prospect_created"
    prospect_updated = "prospect_updated"
    stage_moved = "stage_moved"
    marked_contacted = "marked_contacted"
    note_added = "note_added"
    message_copied = "message_copied"
    email_found = "email_found"
    email_verified = "email_verified"


class Activity(Base):
    __tablename__ = "activities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    prospect_id: Mapped[int | None] = mapped_column(ForeignKey("prospects.id", ondelete="CASCADE"), index=True)

    type: Mapped[ActivityType] = mapped_column(Enum(ActivityType, name="activity_type"), nullable=False, index=True)
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    owner: Mapped["User"] = relationship(back_populates="activities")
    prospect: Mapped["Prospect"] = relationship(back_populates="activities")


class IntegrationKey(Base):
    __tablename__ = "integration_keys"
    __table_args__ = (UniqueConstraint("owner_id", "provider", name="uq_integration_owner_provider"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    provider: Mapped[str] = mapped_column(String(64), nullable=False)  # hunter/apollo/clearbit/gmail/anthropic
    encrypted_value: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def new_id() -> str:
    return uuid4().hex


def utcnow() -> datetime:
    return datetime.now(UTC)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120), default="")
    password_hash: Mapped[str] = mapped_column(String(255))

    projects: Mapped[list[Project]] = relationship(
        back_populates="owner", cascade="all, delete-orphan", lazy="selectin"
    )


class Project(TimestampMixin, Base):
    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    tagline: Mapped[str] = mapped_column(String(240), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    headline: Mapped[str] = mapped_column(String(200), default="Get in early.")
    subheadline: Mapped[str] = mapped_column(
        String(400), default="Join the waitlist and move up the queue by inviting friends."
    )
    success_message: Mapped[str] = mapped_column(
        String(300), default="You're in. Share your link to jump the queue."
    )
    accent: Mapped[str] = mapped_column(String(16), default="#C6FF4F")
    launch_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True)
    double_opt_in: Mapped[bool] = mapped_column(Boolean, default=True)
    referral_jump: Mapped[int] = mapped_column(Integer, default=50)
    seats_total: Mapped[int] = mapped_column(Integer, default=1000)
    website: Mapped[str] = mapped_column(String(240), default="")
    brand_note: Mapped[str] = mapped_column(String(240), default="")

    owner: Mapped[User] = relationship(back_populates="projects")
    subscribers: Mapped[list[Subscriber]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    cohorts: Mapped[list[Cohort]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="Cohort.wave"
    )
    milestones: Mapped[list[Milestone]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="Milestone.threshold"
    )
    templates: Mapped[list[EmailTemplate]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    rules: Mapped[list[NudgeRule]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )


class Subscriber(TimestampMixin, Base):
    __tablename__ = "subscribers"
    __table_args__ = (
        UniqueConstraint("project_id", "email", name="uq_subscriber_project_email"),
        UniqueConstraint("ref_code", name="uq_subscriber_ref_code"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    email: Mapped[str] = mapped_column(String(255), index=True)
    name: Mapped[str] = mapped_column(String(120), default="")
    ref_code: Mapped[str] = mapped_column(String(16), index=True)
    referred_by_id: Mapped[str | None] = mapped_column(
        ForeignKey("subscribers.id", ondelete="SET NULL"), nullable=True, index=True
    )

    # pending -> confirmed -> invited -> activated -> converted | unsubscribed
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    referral_count: Mapped[int] = mapped_column(Integer, default=0, index=True)
    confirm_token: Mapped[str] = mapped_column(String(64), unique=True, index=True)

    source: Mapped[str] = mapped_column(String(80), default="direct")
    utm_source: Mapped[str] = mapped_column(String(120), default="")
    utm_medium: Mapped[str] = mapped_column(String(120), default="")
    utm_campaign: Mapped[str] = mapped_column(String(120), default="")
    country: Mapped[str] = mapped_column(String(8), default="")

    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    invited_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    activated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    converted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    revenue_cents: Mapped[int] = mapped_column(Integer, default=0)
    last_email_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    emails_sent_today: Mapped[int] = mapped_column(Integer, default=0)
    email_day: Mapped[str] = mapped_column(String(10), default="")

    project: Mapped[Project] = relationship(back_populates="subscribers")
    referrer: Mapped[Subscriber | None] = relationship(
        "Subscriber",
        remote_side="Subscriber.id",
        foreign_keys="Subscriber.referred_by_id",
        back_populates="referrals",
    )
    referrals: Mapped[list[Subscriber]] = relationship(
        "Subscriber",
        back_populates="referrer",
        foreign_keys="Subscriber.referred_by_id",
    )


class Cohort(TimestampMixin, Base):
    __tablename__ = "cohorts"
    __table_args__ = (UniqueConstraint("project_id", "wave", name="uq_cohort_wave"),)

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(120))
    wave: Mapped[int] = mapped_column(Integer, default=1)
    seats: Mapped[int] = mapped_column(Integer, default=100)
    # draft | open | closed
    status: Mapped[str] = mapped_column(String(20), default="draft", index=True)
    note: Mapped[str] = mapped_column(String(300), default="")
    opens_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    closes_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    project: Mapped[Project] = relationship(back_populates="cohorts")
    members: Mapped[list[CohortMember]] = relationship(
        back_populates="cohort", cascade="all, delete-orphan"
    )


class CohortMember(TimestampMixin, Base):
    __tablename__ = "cohort_members"
    __table_args__ = (
        UniqueConstraint("cohort_id", "subscriber_id", name="uq_cohort_member"),
        UniqueConstraint("token", name="uq_cohort_member_token"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    cohort_id: Mapped[str] = mapped_column(ForeignKey("cohorts.id", ondelete="CASCADE"), index=True)
    subscriber_id: Mapped[str] = mapped_column(
        ForeignKey("subscribers.id", ondelete="CASCADE"), index=True
    )
    token: Mapped[str] = mapped_column(String(64), index=True)
    seat: Mapped[int] = mapped_column(Integer, default=0)
    # invited | claimed | revoked
    state: Mapped[str] = mapped_column(String(20), default="invited")
    invited_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    claimed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    cohort: Mapped[Cohort] = relationship(back_populates="members")
    subscriber: Mapped[Subscriber] = relationship(lazy="joined")


class Milestone(TimestampMixin, Base):
    __tablename__ = "milestones"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    threshold: Mapped[int] = mapped_column(Integer, default=3)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(String(300), default="")
    reward: Mapped[str] = mapped_column(String(200), default="")
    emoji: Mapped[str] = mapped_column(String(8), default="◆")

    project: Mapped[Project] = relationship(back_populates="milestones")
    unlocks: Mapped[list[MilestoneUnlock]] = relationship(
        back_populates="milestone", cascade="all, delete-orphan"
    )


class MilestoneUnlock(Base):
    __tablename__ = "milestone_unlocks"
    __table_args__ = (
        UniqueConstraint("milestone_id", "subscriber_id", name="uq_milestone_unlock"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    milestone_id: Mapped[str] = mapped_column(
        ForeignKey("milestones.id", ondelete="CASCADE"), index=True
    )
    subscriber_id: Mapped[str] = mapped_column(
        ForeignKey("subscribers.id", ondelete="CASCADE"), index=True
    )
    unlocked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    notified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    milestone: Mapped[Milestone] = relationship(back_populates="unlocks", lazy="joined")
    subscriber: Mapped[Subscriber] = relationship(lazy="joined")


class EmailTemplate(TimestampMixin, Base):
    __tablename__ = "email_templates"
    __table_args__ = (UniqueConstraint("project_id", "key", name="uq_template_key"),)

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    key: Mapped[str] = mapped_column(String(60))
    name: Mapped[str] = mapped_column(String(120), default="")
    subject: Mapped[str] = mapped_column(String(240))
    body: Mapped[str] = mapped_column(Text)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)

    project: Mapped[Project] = relationship(back_populates="templates")


class NudgeRule(TimestampMixin, Base):
    __tablename__ = "nudge_rules"
    __table_args__ = (UniqueConstraint("project_id", "trigger", name="uq_rule_trigger"),)

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    trigger: Mapped[str] = mapped_column(String(40))
    template_key: Mapped[str] = mapped_column(String(60))
    delay_hours: Mapped[int] = mapped_column(Integer, default=24)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    last_run_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sent_total: Mapped[int] = mapped_column(Integer, default=0)

    project: Mapped[Project] = relationship(back_populates="rules")


class EmailLog(Base):
    __tablename__ = "email_logs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    subscriber_id: Mapped[str | None] = mapped_column(
        ForeignKey("subscribers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    template_key: Mapped[str] = mapped_column(String(60), default="")
    subject: Mapped[str] = mapped_column(String(240), default="")
    to_email: Mapped[str] = mapped_column(String(255), default="")
    status: Mapped[str] = mapped_column(String(20), default="queued", index=True)
    provider: Mapped[str] = mapped_column(String(20), default="console")
    provider_id: Mapped[str] = mapped_column(String(120), default="")
    error: Mapped[str] = mapped_column(String(400), default="")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, index=True
    )


class Event(Base):
    __tablename__ = "events"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    subscriber_id: Mapped[str | None] = mapped_column(
        ForeignKey("subscribers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    type: Mapped[str] = mapped_column(String(40), index=True)
    props: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, index=True
    )

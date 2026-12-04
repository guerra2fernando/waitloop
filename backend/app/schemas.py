from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Auth ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(default="", max_length=120)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORM):
    id: str
    email: str
    name: str
    created_at: datetime


class AuthOut(BaseModel):
    user: UserOut
    token: str


# ---------- Projects ----------
class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str = Field(default="", max_length=80)
    tagline: str = ""
    headline: str = "Get in early."
    subheadline: str = "Join the waitlist and move up the queue by inviting friends."
    accent: str = "#C6FF4F"
    launch_at: datetime | None = None
    double_opt_in: bool = True
    seats_total: int = 1000
    referral_jump: int = 50


class ProjectUpdate(BaseModel):
    name: str | None = None
    tagline: str | None = None
    description: str | None = None
    headline: str | None = None
    subheadline: str | None = None
    success_message: str | None = None
    accent: str | None = None
    launch_at: datetime | None = None
    is_published: bool | None = None
    double_opt_in: bool | None = None
    referral_jump: int | None = None
    seats_total: int | None = None
    website: str | None = None
    brand_note: str | None = None


class ProjectOut(ORM):
    id: str
    slug: str
    name: str
    tagline: str
    description: str
    headline: str
    subheadline: str
    success_message: str
    accent: str
    launch_at: datetime | None
    is_published: bool
    double_opt_in: bool
    referral_jump: int
    seats_total: int
    website: str
    brand_note: str
    created_at: datetime


class ProjectSummary(ProjectOut):
    waitlist_count: int = 0
    confirmed_count: int = 0
    invited_count: int = 0
    converted_count: int = 0
    referral_count: int = 0
    revenue_cents: int = 0
    k_factor: float = 0.0
    growth_7d: int = 0
    trend: list[int] = []
    next_wave: dict[str, Any] | None = None


# ---------- Public ----------
class JoinIn(BaseModel):
    email: EmailStr
    name: str = Field(default="", max_length=120)
    ref: str = Field(default="", max_length=16)
    source: str = Field(default="direct", max_length=80)
    utm_source: str = ""
    utm_medium: str = ""
    utm_campaign: str = ""
    website: str = ""  # honeypot


class JoinOut(BaseModel):
    ok: bool = True
    status: str
    message: str
    ref_code: str = ""
    position: int | None = None
    referral_link: str = ""
    needs_confirm: bool = False
    already_joined: bool = False


class MilestoneStatus(BaseModel):
    id: str
    threshold: int
    title: str
    description: str
    reward: str
    emoji: str
    unlocked: bool
    progress: int
    remaining: int


class ReferralItem(BaseModel):
    name: str
    status: str
    joined_at: datetime


class SubscriberStatusOut(BaseModel):
    ref_code: str
    name: str
    email: str
    status: str
    position: int | None
    queue_size: int
    referral_count: int
    referral_link: str
    jump_per_referral: int
    next_jump: int | None
    milestones: list[MilestoneStatus]
    referrals: list[ReferralItem]
    invites_open: bool
    invite_url: str | None = None
    launch_at: datetime | None
    created_at: datetime


class LeaderboardItem(BaseModel):
    rank: int
    name: str
    referrals: int
    is_you: bool = False


class PublicProjectOut(BaseModel):
    slug: str
    name: str
    tagline: str
    description: str
    headline: str
    subheadline: str
    success_message: str
    accent: str
    launch_at: datetime | None
    seats_total: int
    waitlist_count: int
    confirmed_count: int
    spots_claimed: int
    referral_jump: int
    growth_7d: int
    trend: list[int]
    k_factor: float = 0.0
    next_wave: dict[str, Any] | None
    milestones: list[MilestoneStatus]
    leaderboard: list[LeaderboardItem]
    recent_joins: list[dict[str, Any]]
    is_open: bool


# ---------- Subscribers ----------
class SubscriberOut(ORM):
    id: str
    email: str
    name: str
    ref_code: str
    status: str
    referral_count: int
    position: int | None = None
    source: str
    country: str
    created_at: datetime
    confirmed_at: datetime | None
    invited_at: datetime | None
    activated_at: datetime | None
    converted_at: datetime | None
    revenue_cents: int


class SubscriberPage(BaseModel):
    items: list[SubscriberOut]
    total: int
    page: int
    page_size: int


class SubscriberUpdate(BaseModel):
    status: (
        Literal["pending", "confirmed", "invited", "activated", "converted", "unsubscribed"] | None
    ) = None
    revenue_cents: int | None = None
    name: str | None = None


# ---------- Cohorts ----------
class CohortCreate(BaseModel):
    name: str
    seats: int = Field(default=100, ge=1, le=100000)
    wave: int | None = None
    note: str = ""
    opens_at: datetime | None = None
    closes_at: datetime | None = None


class CohortUpdate(BaseModel):
    name: str | None = None
    seats: int | None = None
    note: str | None = None
    opens_at: datetime | None = None
    closes_at: datetime | None = None
    status: Literal["draft", "open", "closed"] | None = None


class CohortMemberOut(ORM):
    id: str
    subscriber_id: str
    seat: int
    state: str
    invited_at: datetime | None
    claimed_at: datetime | None
    subscriber: SubscriberOut | None = None


class CohortOut(ORM):
    id: str
    name: str
    wave: int
    seats: int
    status: str
    note: str
    opens_at: datetime | None
    closes_at: datetime | None
    created_at: datetime
    filled: int = 0
    claimed: int = 0


class CohortDetail(CohortOut):
    members: list[CohortMemberOut] = []


# ---------- Milestones ----------
class MilestoneCreate(BaseModel):
    threshold: int = Field(ge=1, le=100000)
    title: str
    description: str = ""
    reward: str = ""
    emoji: str = "◆"


class MilestoneUpdate(BaseModel):
    threshold: int | None = None
    title: str | None = None
    description: str | None = None
    reward: str | None = None
    emoji: str | None = None


class MilestoneOut(ORM):
    id: str
    threshold: int
    title: str
    description: str
    reward: str
    emoji: str


# ---------- Emails ----------
class TemplateOut(ORM):
    id: str
    key: str
    name: str
    subject: str
    body: str
    enabled: bool
    updated_at: datetime


class TemplateUpdate(BaseModel):
    subject: str | None = None
    body: str | None = None
    enabled: bool | None = None


class RuleOut(ORM):
    id: str
    trigger: str
    template_key: str
    delay_hours: int
    enabled: bool
    sent_total: int
    last_run_at: datetime | None


class RuleUpdate(BaseModel):
    delay_hours: int | None = None
    enabled: bool | None = None
    template_key: str | None = None


class EmailLogOut(ORM):
    id: str
    template_key: str
    subject: str
    to_email: str
    status: str
    provider: str
    error: str
    created_at: datetime


class NudgeRunOut(BaseModel):
    sent: int
    scanned: int
    details: list[dict[str, Any]]


class SendTestIn(BaseModel):
    to: EmailStr
    template_key: str = "welcome"


# ---------- Invite ----------
class InviteOut(BaseModel):
    token: str
    project_name: str
    project_slug: str
    cohort_name: str
    wave: int
    seat: int
    seats: int
    subscriber_name: str
    email: str
    state: str
    accent: str
    headline: str
    note: str
    opens_at: datetime | None


class ClaimOut(BaseModel):
    ok: bool
    status: str
    message: str
    project_slug: str
    referral_link: str
    next_steps: list[str]


# ---------- Analytics ----------
class AnalyticsOverview(BaseModel):
    waitlist: int
    confirmed: int
    invited: int
    activated: int
    converted: int
    unsubscribed: int
    pending: int
    referrals: int
    k_factor: float
    viral_cycle_hours: float | None
    activation_rate: float
    conversion_rate: float
    revenue_cents: int
    avg_referrals: float
    growth_7d: int
    growth_30d: int
    series: list[dict[str, Any]]
    sources: list[dict[str, Any]]
    funnel: list[dict[str, Any]]
    top_referrers: list[dict[str, Any]]
    cohorts: list[dict[str, Any]]
    stalls: list[dict[str, Any]]
    milestones: list[dict[str, Any]]

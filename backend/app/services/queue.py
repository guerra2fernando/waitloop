from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Cohort, CohortMember, Milestone, MilestoneUnlock, Project, Subscriber
from app.utils import as_aware, first_name, mask_email, utcnow

ACTIVE_STATUSES = ("confirmed", "invited", "activated", "converted")
FUNNEL_STATUSES = ("pending", "confirmed", "invited", "activated", "converted")


def referral_link(ref_code: str) -> str:
    from app.config import settings

    return f"{settings.public_base_url.rstrip('/')}/r/{ref_code}"


async def queue_size(db: AsyncSession, project_id: str) -> int:
    result = await db.execute(
        select(func.count(Subscriber.id)).where(
            Subscriber.project_id == project_id,
            Subscriber.status.in_(ACTIVE_STATUSES),
        )
    )
    return int(result.scalar() or 0)


async def position_for(db: AsyncSession, sub: Subscriber) -> int | None:
    if sub.status not in ACTIVE_STATUSES:
        return None
    result = await db.execute(
        select(func.count(Subscriber.id)).where(
            Subscriber.project_id == sub.project_id,
            Subscriber.status.in_(ACTIVE_STATUSES),
            or_(
                Subscriber.referral_count > sub.referral_count,
                and_(
                    Subscriber.referral_count == sub.referral_count,
                    Subscriber.created_at < sub.created_at,
                ),
            ),
        )
    )
    return int(result.scalar() or 0) + 1


async def estimate_jump(db: AsyncSession, sub: Subscriber) -> tuple[int, int | None]:
    """Return (people passed per referral right now, referrals needed for next milestone)."""
    total = await queue_size(db, sub.project_id)
    if total == 0:
        return 0, None
    # A referral lifts the subscriber above everyone with fewer referrals.
    result = await db.execute(
        select(func.count(Subscriber.id)).where(
            Subscriber.project_id == sub.project_id,
            Subscriber.status.in_(ACTIVE_STATUSES),
            Subscriber.referral_count <= sub.referral_count,
        )
    )
    ahead = int(result.scalar() or 0)
    jump = max(1, min(total, ahead))
    return jump, None


async def status_payload(db: AsyncSession, project: Project, sub: Subscriber) -> dict[str, Any]:
    position = await position_for(db, sub)
    total = await queue_size(db, project.id)

    milestones = (
        (
            await db.execute(
                select(Milestone)
                .where(Milestone.project_id == project.id)
                .order_by(Milestone.threshold)
            )
        )
        .scalars()
        .all()
    )
    unlocked_ids = set(
        (
            await db.execute(
                select(MilestoneUnlock.milestone_id).where(MilestoneUnlock.subscriber_id == sub.id)
            )
        )
        .scalars()
        .all()
    )

    ms_payload = []
    for m in milestones:
        ms_payload.append(
            {
                "id": m.id,
                "threshold": m.threshold,
                "title": m.title,
                "description": m.description,
                "reward": m.reward,
                "emoji": m.emoji,
                "unlocked": m.id in unlocked_ids or sub.referral_count >= m.threshold,
                "progress": min(sub.referral_count, m.threshold),
                "remaining": max(0, m.threshold - sub.referral_count),
            }
        )

    referrals = (
        (
            await db.execute(
                select(Subscriber)
                .where(Subscriber.referred_by_id == sub.id)
                .order_by(Subscriber.created_at.desc())
                .limit(50)
            )
        )
        .scalars()
        .all()
    )

    jump, _ = await estimate_jump(db, sub)

    # Open invite?
    invite = (
        await db.execute(
            select(CohortMember, Cohort)
            .join(Cohort, Cohort.id == CohortMember.cohort_id)
            .where(
                CohortMember.subscriber_id == sub.id,
                CohortMember.state == "invited",
                Cohort.status == "open",
            )
            .order_by(Cohort.wave.desc())
            .limit(1)
        )
    ).first()

    from app.config import settings

    invite_url = (
        f"{settings.public_base_url.rstrip('/')}/invite/{invite[0].token}" if invite else None
    )

    return {
        "ref_code": sub.ref_code,
        "name": sub.name,
        "email": mask_email(sub.email),
        "status": sub.status,
        "position": position,
        "queue_size": total,
        "referral_count": sub.referral_count,
        "referral_link": referral_link(sub.ref_code),
        "jump_per_referral": jump,
        "next_jump": None,
        "milestones": ms_payload,
        "referrals": [
            {
                "name": first_name(r.name, r.email),
                "status": r.status,
                "joined_at": r.created_at,
            }
            for r in referrals
        ],
        "invites_open": bool(invite),
        "invite_url": invite_url,
        "launch_at": project.launch_at,
        "created_at": sub.created_at,
    }


async def leaderboard(
    db: AsyncSession, project_id: str, limit: int = 5, you_id: str | None = None
) -> list[dict[str, Any]]:
    rows = (
        await db.execute(
            select(Subscriber)
            .where(
                Subscriber.project_id == project_id,
                Subscriber.status.in_(ACTIVE_STATUSES),
                Subscriber.referral_count > 0,
            )
            .order_by(Subscriber.referral_count.desc(), Subscriber.created_at.asc())
            .limit(limit)
        )
    ).scalars()
    out = []
    for i, row in enumerate(rows, start=1):
        out.append(
            {
                "rank": i,
                "name": first_name(row.name, row.email),
                "referrals": row.referral_count,
                "is_you": bool(you_id and row.id == you_id),
            }
        )
    return out


async def daily_joins(db: AsyncSession, project_id: str, days: int = 14) -> list[int]:
    start = utcnow() - timedelta(days=days - 1)
    rows = (
        await db.execute(
            select(Subscriber.created_at).where(
                Subscriber.project_id == project_id,
                Subscriber.status.in_(ACTIVE_STATUSES),
                Subscriber.created_at >= start.replace(hour=0, minute=0, second=0, microsecond=0),
            )
        )
    ).scalars()
    buckets = {i: 0 for i in range(days)}
    for created in rows:
        created = as_aware(created)
        idx = (created.date() - start.date()).days
        if 0 <= idx < days:
            buckets[idx] += 1
    return [buckets[i] for i in range(days)]


async def recent_joins(db: AsyncSession, project_id: str, limit: int = 6) -> list[dict[str, Any]]:
    rows = (
        await db.execute(
            select(Subscriber)
            .where(Subscriber.project_id == project_id, Subscriber.status.in_(ACTIVE_STATUSES))
            .order_by(Subscriber.created_at.desc())
            .limit(limit)
        )
    ).scalars()
    return [
        {
            "name": first_name(r.name, r.email),
            "country": r.country,
            "when": as_aware(r.created_at).isoformat() if r.created_at else None,
        }
        for r in rows
    ]


async def next_wave(db: AsyncSession, project_id: str) -> dict[str, Any] | None:
    rows = (
        (
            await db.execute(
                select(Cohort)
                .where(Cohort.project_id == project_id, Cohort.status.in_(("open", "draft")))
                .order_by(Cohort.wave.asc())
            )
        )
        .scalars()
        .all()
    )
    if not rows:
        return None

    filled_by_id: dict[str, int] = {}
    for cohort in rows:
        filled_by_id[cohort.id] = int(
            (
                await db.execute(
                    select(func.count(CohortMember.id)).where(CohortMember.cohort_id == cohort.id)
                )
            ).scalar()
            or 0
        )

    def available(c: Cohort) -> bool:
        return c.status == "open" and filled_by_id[c.id] < c.seats

    chosen = next((c for c in rows if available(c)), None)
    if chosen is None:
        chosen = next((c for c in rows if c.status == "draft"), None)
    if chosen is None:
        chosen = next((c for c in rows if c.status == "open"), None)
    if chosen is None:
        return None

    filled = filled_by_id[chosen.id]
    return {
        "id": chosen.id,
        "name": chosen.name,
        "wave": chosen.wave,
        "seats": chosen.seats,
        "filled": filled,
        "status": chosen.status,
        "opens_at": as_aware(chosen.opens_at).isoformat() if chosen.opens_at else None,
        "closes_at": as_aware(chosen.closes_at).isoformat() if chosen.closes_at else None,
    }


async def public_milestones(db: AsyncSession, project_id: str) -> list[dict[str, Any]]:
    rows = (
        (
            await db.execute(
                select(Milestone)
                .where(Milestone.project_id == project_id)
                .order_by(Milestone.threshold)
            )
        )
        .scalars()
        .all()
    )
    return [
        {
            "id": m.id,
            "threshold": m.threshold,
            "title": m.title,
            "description": m.description,
            "reward": m.reward,
            "emoji": m.emoji,
            "unlocked": False,
            "progress": 0,
            "remaining": m.threshold,
        }
        for m in rows
    ]


async def count_statuses(db: AsyncSession, project_id: str) -> dict[str, int]:
    rows = (
        await db.execute(
            select(Subscriber.status, func.count(Subscriber.id))
            .where(Subscriber.project_id == project_id)
            .group_by(Subscriber.status)
        )
    ).all()
    counts = {s: 0 for s in FUNNEL_STATUSES}
    counts["unsubscribed"] = 0
    for status, count in rows:
        counts[status] = int(count)
    return counts


def days_ago(n: int) -> datetime:
    return utcnow() - timedelta(days=n)

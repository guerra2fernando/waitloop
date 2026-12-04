"""Lifecycle nudge engine.

Runs inside the API process on a short interval. Each rule is deliberately
narrow, rate-limited per subscriber, and recorded in the outbox so operators
can see exactly what was sent and why.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import (
    Cohort,
    CohortMember,
    Milestone,
    MilestoneUnlock,
    NudgeRule,
    Project,
    Subscriber,
)
from app.services import queue as queue_service
from app.services.emails import send_email
from app.utils import utcnow

logger = logging.getLogger("waitloop.nudges")


def _aware(dt: datetime | None) -> datetime | None:
    if dt and dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt


async def _eligible_no_referral(
    db: AsyncSession, project: Project, rule: NudgeRule, now: datetime
) -> list[Subscriber]:
    cutoff = now - timedelta(hours=rule.delay_hours)
    rows = (
        await db.execute(
            select(Subscriber).where(
                Subscriber.project_id == project.id,
                Subscriber.status == "confirmed",
                Subscriber.referral_count == 0,
                Subscriber.confirmed_at.is_not(None),
                Subscriber.confirmed_at <= cutoff,
            )
        )
    ).scalars()
    return list(rows)


async def _eligible_near_milestone(
    db: AsyncSession, project: Project, rule: NudgeRule, now: datetime
) -> list[tuple[Subscriber, Milestone]]:
    milestones = (
        (await db.execute(select(Milestone).where(Milestone.project_id == project.id)))
        .scalars()
        .all()
    )
    if not milestones:
        return []
    subs = (
        (
            await db.execute(
                select(Subscriber).where(
                    Subscriber.project_id == project.id,
                    Subscriber.status.in_(queue_service.ACTIVE_STATUSES),
                    Subscriber.referral_count > 0,
                )
            )
        )
        .scalars()
        .all()
    )
    out: list[tuple[Subscriber, Milestone]] = []
    unlocked = set(
        (
            await db.execute(
                select(MilestoneUnlock.subscriber_id, MilestoneUnlock.milestone_id).where(
                    MilestoneUnlock.subscriber_id.in_([s.id for s in subs] or [""])
                )
            )
        ).all()
    )
    for sub in subs:
        for m in milestones:
            if sub.referral_count == m.threshold - 1 and (sub.id, m.id) not in unlocked:
                out.append((sub, m))
                break
    return out


async def _eligible_stalled(
    db: AsyncSession, project: Project, rule: NudgeRule, now: datetime
) -> list[tuple[Subscriber, Cohort, CohortMember]]:
    cutoff = now - timedelta(hours=rule.delay_hours)
    rows = (
        await db.execute(
            select(Subscriber, Cohort, CohortMember)
            .join(CohortMember, CohortMember.subscriber_id == Subscriber.id)
            .join(Cohort, Cohort.id == CohortMember.cohort_id)
            .where(
                Subscriber.project_id == project.id,
                CohortMember.state == "invited",
                CohortMember.invited_at.is_not(None),
                CohortMember.invited_at <= cutoff,
                Cohort.status.in_(("open", "closed")),
            )
        )
    ).all()
    return [(r[0], r[1], r[2]) for r in rows]


async def _eligible_launch(
    db: AsyncSession, project: Project, rule: NudgeRule, now: datetime
) -> list[Subscriber]:
    launch = _aware(project.launch_at)
    if not launch:
        return []
    window = now + timedelta(hours=rule.delay_hours)
    if launch > window or launch < now:
        return []
    rows = (
        await db.execute(
            select(Subscriber).where(
                Subscriber.project_id == project.id,
                Subscriber.status.in_(queue_service.ACTIVE_STATUSES),
            )
        )
    ).scalars()
    return list(rows)


async def _position_and_queue(db: AsyncSession, sub: Subscriber) -> tuple[int | str, int | str]:
    try:
        pos = await queue_service.position_for(db, sub)
        size = await queue_service.queue_size(db, sub.project_id)
        return pos or "—", size
    except Exception:
        return "—", "—"


async def run_rule(
    db: AsyncSession, project: Project, rule: NudgeRule, *, dry_run: bool = False
) -> dict[str, Any]:
    now = utcnow()
    scanned = 0
    sent = 0
    skipped = 0
    samples: list[dict[str, Any]] = []

    async def dispatch(sub: Subscriber, context: dict[str, Any]) -> bool:
        nonlocal sent, skipped
        if dry_run:
            samples.append({"email": sub.email, "template": rule.template_key})
            sent += 1
            return True
        if (sub.emails_sent_today or 0) >= settings.email_daily_cap:
            skipped += 1
            return False
        log = await send_email(
            db,
            project=project,
            subscriber=sub,
            template_key=rule.template_key,
            context=context,
        )
        if log and log.status in ("sent", "logged"):
            sent += 1
            samples.append({"email": sub.email, "template": rule.template_key})
            return True
        skipped += 1
        return False

    if rule.trigger == "no_referral":
        subs = await _eligible_no_referral(db, project, rule, now)
        scanned = len(subs)
        for sub in subs:
            pos, size = await _position_and_queue(db, sub)
            await dispatch(sub, {"position": pos, "queue_size": size})

    elif rule.trigger == "near_milestone":
        pairs = await _eligible_near_milestone(db, project, rule, now)
        scanned = len(pairs)
        for sub, milestone in pairs:
            pos, _ = await _position_and_queue(db, sub)
            await dispatch(
                sub,
                {
                    "position": pos,
                    "milestone_title": milestone.title,
                    "milestone_threshold": milestone.threshold,
                    "milestone_reward": milestone.reward,
                    "milestone_description": milestone.description,
                },
            )

    elif rule.trigger == "stalled_invite":
        rows = await _eligible_stalled(db, project, rule, now)
        scanned = len(rows)
        for sub, cohort, member in rows:
            await dispatch(
                sub,
                {
                    "cohort_name": cohort.name,
                    "wave": cohort.wave,
                    "seat": member.seat,
                    "seats": cohort.seats,
                    "invite_url": f"{settings.public_base_url.rstrip('/')}/invite/{member.token}",
                },
            )

    elif rule.trigger == "launch_countdown":
        subs = await _eligible_launch(db, project, rule, now)
        scanned = len(subs)
        launch = _aware(project.launch_at)
        days = max(0, (launch - now).days) if launch else 0
        for sub in subs:
            pos, _ = await _position_and_queue(db, sub)
            await dispatch(sub, {"days": days, "position": pos})

    rule.last_run_at = now
    rule.sent_total = (rule.sent_total or 0) + sent
    return {
        "trigger": rule.trigger,
        "scanned": scanned,
        "sent": sent,
        "skipped": skipped,
        "samples": samples[:10],
    }


async def run_project(
    db: AsyncSession, project: Project, *, dry_run: bool = False, trigger: str | None = None
) -> list[dict[str, Any]]:
    rules = (
        (
            await db.execute(
                select(NudgeRule).where(
                    NudgeRule.project_id == project.id, NudgeRule.enabled.is_(True)
                )
            )
        )
        .scalars()
        .all()
    )
    results = []
    for rule in rules:
        if trigger and rule.trigger != trigger:
            continue
        results.append(await run_rule(db, project, rule, dry_run=dry_run))
    return results


async def run_all(db: AsyncSession) -> list[dict[str, Any]]:
    projects = (await db.execute(select(Project))).scalars().all()
    out = []
    for project in projects:
        results = await run_project(db, project)
        if results:
            out.append({"project": project.slug, "rules": results})
    return out

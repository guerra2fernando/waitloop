from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Cohort, CohortMember, Milestone, MilestoneUnlock, Project, Subscriber
from app.services.queue import ACTIVE_STATUSES, count_statuses, daily_joins
from app.utils import as_aware, first_name, utcnow


def _day(dt: datetime | None) -> str | None:
    if not dt:
        return None
    return as_aware(dt).strftime("%Y-%m-%d")


async def overview(db: AsyncSession, project: Project, days: int = 30) -> dict[str, Any]:
    now = utcnow()
    start = now - timedelta(days=days)

    subs = (
        (await db.execute(select(Subscriber).where(Subscriber.project_id == project.id)))
        .scalars()
        .all()
    )
    counts = await count_statuses(db, project.id)

    confirmed_plus = sum(counts.get(s, 0) for s in ACTIVE_STATUSES)
    invited_plus = (
        counts.get("invited", 0) + counts.get("activated", 0) + counts.get("converted", 0)
    )
    activated_plus = counts.get("activated", 0) + counts.get("converted", 0)

    referrals_total = sum(1 for s in subs if s.referred_by_id and s.status != "pending")
    k_factor = round(referrals_total / confirmed_plus, 3) if confirmed_plus else 0.0

    # viral cycle: time from a subscriber confirming to their first referral confirming
    by_id = {s.id: s for s in subs}
    cycles: list[float] = []
    for s in subs:
        if s.referred_by_id and s.confirmed_at:
            ref = by_id.get(s.referred_by_id)
            if ref and ref.confirmed_at:
                t0 = as_aware(ref.confirmed_at)
                t1 = as_aware(s.confirmed_at)
                delta = (t1 - t0).total_seconds() / 3600
                if delta >= 0:
                    cycles.append(delta)
    viral_cycle = round(sum(cycles) / len(cycles), 1) if cycles else None

    activation_rate = round(activated_plus / invited_plus, 3) if invited_plus else 0.0
    conversion_rate = (
        round(counts.get("converted", 0) / activated_plus, 3) if activated_plus else 0.0
    )
    revenue = sum(s.revenue_cents or 0 for s in subs)
    avg_referrals = round(referrals_total / confirmed_plus, 2) if confirmed_plus else 0.0

    joins_7d = sum(
        1
        for s in subs
        if as_aware(s.created_at) >= now - timedelta(days=7) and s.status != "pending"
    )
    joins_30d = sum(
        1
        for s in subs
        if as_aware(s.created_at) >= now - timedelta(days=30) and s.status != "pending"
    )

    series: list[dict[str, Any]] = []
    buckets: dict[str, Counter] = defaultdict(Counter)
    for s in subs:
        created = _day(s.created_at)
        if created and created >= start.strftime("%Y-%m-%d"):
            buckets[created]["joins"] += 1
            if s.referred_by_id:
                buckets[created]["referrals"] += 1
        for field, key in (
            ("invited_at", "invites"),
            ("activated_at", "activations"),
            ("converted_at", "conversions"),
        ):
            value = _day(getattr(s, field))
            if value and value >= start.strftime("%Y-%m-%d"):
                buckets[value][key] += 1

    for i in range(days, -1, -1):
        d = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        row = buckets.get(d, Counter())
        series.append(
            {
                "date": d,
                "joins": int(row.get("joins", 0)),
                "referrals": int(row.get("referrals", 0)),
                "invites": int(row.get("invites", 0)),
                "activations": int(row.get("activations", 0)),
                "conversions": int(row.get("conversions", 0)),
            }
        )

    source_counter: Counter = Counter()
    for s in subs:
        if s.status == "pending":
            continue
        label = (s.utm_source or s.source or "direct").strip().lower()
        source_counter[label] += 1
    sources = [{"name": name, "count": count} for name, count in source_counter.most_common(8)]

    funnel = [
        {"stage": "Joined", "count": len(subs), "key": "joined"},
        {
            "stage": "Confirmed",
            "count": confirmed_plus,
            "key": "confirmed",
        },
        {"stage": "Invited", "count": invited_plus, "key": "invited"},
        {"stage": "Activated", "count": activated_plus, "key": "activated"},
        {"stage": "Converted", "count": counts.get("converted", 0), "key": "converted"},
    ]

    top_rows = (
        await db.execute(
            select(Subscriber)
            .where(
                Subscriber.project_id == project.id,
                Subscriber.referral_count > 0,
            )
            .order_by(Subscriber.referral_count.desc(), Subscriber.created_at.asc())
            .limit(8)
        )
    ).scalars()
    top_referrers = []
    for s in top_rows:
        converted = int(
            (
                await db.execute(
                    select(func.count(Subscriber.id)).where(
                        Subscriber.referred_by_id == s.id,
                        Subscriber.status.in_(("activated", "converted")),
                    )
                )
            ).scalar()
            or 0
        )
        top_referrers.append(
            {
                "id": s.id,
                "name": first_name(s.name, s.email),
                "email": s.email,
                "referrals": s.referral_count,
                "activated": converted,
                "status": s.status,
            }
        )

    cohort_rows = (
        (
            await db.execute(
                select(Cohort).where(Cohort.project_id == project.id).order_by(Cohort.wave.asc())
            )
        )
        .scalars()
        .all()
    )
    cohorts = []
    stalls = []
    for c in cohort_rows:
        filled = int(
            (
                await db.execute(
                    select(func.count(CohortMember.id)).where(CohortMember.cohort_id == c.id)
                )
            ).scalar()
            or 0
        )
        claimed = int(
            (
                await db.execute(
                    select(func.count(CohortMember.id)).where(
                        CohortMember.cohort_id == c.id, CohortMember.state == "claimed"
                    )
                )
            ).scalar()
            or 0
        )
        rate = round(claimed / filled, 3) if filled else 0.0
        age_hours = (now - as_aware(c.created_at)).total_seconds() / 3600
        cohorts.append(
            {
                "id": c.id,
                "name": c.name,
                "wave": c.wave,
                "seats": c.seats,
                "filled": filled,
                "claimed": claimed,
                "claim_rate": rate,
                "status": c.status,
            }
        )
        if c.status != "draft" and filled and age_hours > 48 and rate < 0.35:
            stalls.append(
                {
                    "kind": "cohort",
                    "id": c.id,
                    "title": c.name,
                    "detail": f"{filled - claimed} invitees haven't claimed their seat",
                    "metric": rate,
                    "severity": "high" if rate < 0.15 else "medium",
                }
            )

    waiting = [s for s in subs if s.status == "confirmed"]
    if waiting:
        oldest = min(waiting, key=lambda s: as_aware(s.created_at))
        wait_days = (now - as_aware(oldest.created_at)).days
        stale = sum(1 for s in waiting if (now - as_aware(s.created_at)).days > 21)
        if wait_days > 21 and stale / max(1, len(waiting)) > 0.2:
            stalls.append(
                {
                    "kind": "queue",
                    "id": "queue",
                    "title": "Queue is cooling",
                    "detail": f"{stale} people have waited more than 21 days",
                    "metric": round(stale / len(waiting), 3),
                    "severity": "medium",
                }
            )

    milestone_rows = (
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
    milestones = []
    for m in milestone_rows:
        unlocked = int(
            (
                await db.execute(
                    select(func.count(MilestoneUnlock.id)).where(
                        MilestoneUnlock.milestone_id == m.id
                    )
                )
            ).scalar()
            or 0
        )
        milestones.append(
            {
                "id": m.id,
                "threshold": m.threshold,
                "title": m.title,
                "unlocked": unlocked,
            }
        )

    return {
        "waitlist": len(subs),
        "confirmed": confirmed_plus,
        "invited": counts.get("invited", 0),
        "activated": counts.get("activated", 0),
        "converted": counts.get("converted", 0),
        "unsubscribed": counts.get("unsubscribed", 0),
        "pending": counts.get("pending", 0),
        "referrals": referrals_total,
        "k_factor": k_factor,
        "viral_cycle_hours": viral_cycle,
        "activation_rate": activation_rate,
        "conversion_rate": conversion_rate,
        "revenue_cents": revenue,
        "avg_referrals": avg_referrals,
        "growth_7d": joins_7d,
        "growth_30d": joins_30d,
        "series": series,
        "sources": sources,
        "funnel": funnel,
        "top_referrers": top_referrers,
        "cohorts": cohorts,
        "stalls": stalls,
        "milestones": milestones,
    }


async def project_summaries(db: AsyncSession, project_ids: list[str]) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    now = utcnow()
    for pid in project_ids:
        counts = await count_statuses(db, pid)
        subs = (
            await db.execute(
                select(Subscriber.created_at, Subscriber.referred_by_id, Subscriber.status).where(
                    Subscriber.project_id == pid
                )
            )
        ).all()
        confirmed_plus = sum(counts.get(s, 0) for s in ACTIVE_STATUSES)
        referrals = sum(1 for r in subs if r[1] and r[2] != "pending")
        growth_7d = sum(
            1 for r in subs if as_aware(r[0]) >= now - timedelta(days=7) and r[2] != "pending"
        )
        revenue = int(
            (
                await db.execute(
                    select(func.coalesce(func.sum(Subscriber.revenue_cents), 0)).where(
                        Subscriber.project_id == pid
                    )
                )
            ).scalar()
            or 0
        )
        out[pid] = {
            "waitlist_count": len(subs),
            "confirmed_count": confirmed_plus,
            "invited_count": counts.get("invited", 0)
            + counts.get("activated", 0)
            + counts.get("converted", 0),
            "converted_count": counts.get("converted", 0),
            "referral_count": referrals,
            "revenue_cents": revenue,
            "k_factor": round(referrals / confirmed_plus, 3) if confirmed_plus else 0.0,
            "growth_7d": growth_7d,
            "trend": await daily_joins(db, pid, 14),
        }
    return out

from __future__ import annotations

import time
from collections import defaultdict
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db import get_db
from app.models import (
    Cohort,
    CohortMember,
    Event,
    Milestone,
    MilestoneUnlock,
    Project,
    Subscriber,
)
from app.schemas import ClaimOut, InviteOut, JoinIn, JoinOut, PublicProjectOut, SubscriberStatusOut
from app.services import queue as queue_service
from app.services.emails import send_email
from app.utils import (
    as_aware,
    first_name,
    is_disposable,
    new_ref_code,
    new_token,
    normalize_email,
    utcnow,
)

router = APIRouter(tags=["public"])

_buckets: dict[str, list[float]] = defaultdict(list)


def _rate_limit(key: str, limit: int = 10, window: int = 60) -> None:
    now = time.time()
    bucket = _buckets[key]
    bucket[:] = [t for t in bucket if now - t < window]
    if len(bucket) >= limit:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS, "Too many attempts. Try again shortly."
        )
    bucket.append(now)


def _client_ip(request: Request) -> str:
    return (
        request.headers.get("cf-connecting-ip")
        or request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        or (request.client.host if request.client else "unknown")
    )


async def _get_project(db: AsyncSession, slug: str) -> Project:
    project = (await db.execute(select(Project).where(Project.slug == slug))).scalar_one_or_none()
    if not project or not project.is_published:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Waitlist not found")
    return project


async def _reward_referrer(
    db: AsyncSession, project: Project, referrer: Subscriber, friend: Subscriber
) -> None:
    referrer.referral_count = (referrer.referral_count or 0) + 1
    db.add(
        Event(
            project_id=project.id,
            subscriber_id=referrer.id,
            type="referral_joined",
            props={"friend": friend.ref_code},
        )
    )
    await db.flush()

    pos = await queue_service.position_for(db, referrer)
    size = await queue_service.queue_size(db, project.id)
    await send_email(
        db,
        project=project,
        subscriber=referrer,
        template_key="referral_joined",
        context={
            "friend_name": first_name(friend.name, friend.email),
            "position": pos or "—",
            "queue_size": size,
        },
    )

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
    unlocked = set(
        (
            await db.execute(
                select(MilestoneUnlock.milestone_id).where(
                    MilestoneUnlock.subscriber_id == referrer.id
                )
            )
        )
        .scalars()
        .all()
    )
    highest: Milestone | None = None
    for m in milestones:
        if referrer.referral_count >= m.threshold and m.id not in unlocked:
            db.add(
                MilestoneUnlock(
                    milestone_id=m.id,
                    subscriber_id=referrer.id,
                    unlocked_at=utcnow(),
                )
            )
            highest = m
            db.add(
                Event(
                    project_id=project.id,
                    subscriber_id=referrer.id,
                    type="milestone_unlocked",
                    props={"milestone": m.title, "threshold": m.threshold},
                )
            )
    if highest:
        await db.flush()
        await send_email(
            db,
            project=project,
            subscriber=referrer,
            template_key="milestone",
            context={
                "milestone_title": highest.title,
                "milestone_threshold": highest.threshold,
                "milestone_description": highest.description,
                "milestone_reward": highest.reward,
                "referral_count": referrer.referral_count,
                "position": pos or "—",
            },
            transactional=True,
        )


@router.get("/api/public/projects/{slug}", response_model=PublicProjectOut)
async def public_project(slug: str, db: AsyncSession = Depends(get_db)):
    project = await _get_project(db, slug)
    counts = await queue_service.count_statuses(db, project.id)
    total = await queue_service.queue_size(db, project.id)
    active_total = sum(counts.get(s, 0) for s in queue_service.ACTIVE_STATUSES)
    wave = await queue_service.next_wave(db, project.id)
    launch = as_aware(project.launch_at)
    is_open = launch is None or launch > utcnow()

    trend = await queue_service.daily_joins(db, project.id, 14)
    growth_7d = sum(trend[-7:])
    referrals = int(
        (
            await db.execute(
                select(func.count(Subscriber.id)).where(
                    Subscriber.project_id == project.id,
                    Subscriber.referred_by_id.is_not(None),
                    Subscriber.status.in_(queue_service.ACTIVE_STATUSES),
                )
            )
        ).scalar()
        or 0
    )
    k_factor = round(referrals / total, 3) if total else 0.0

    return PublicProjectOut(
        slug=project.slug,
        name=project.name,
        tagline=project.tagline,
        description=project.description,
        headline=project.headline,
        subheadline=project.subheadline,
        success_message=project.success_message,
        accent=project.accent,
        launch_at=launch,
        seats_total=project.seats_total,
        waitlist_count=counts.get("pending", 0) + total,
        confirmed_count=total,
        spots_claimed=min(project.seats_total, active_total)
        if project.seats_total
        else active_total,
        referral_jump=project.referral_jump,
        growth_7d=growth_7d,
        trend=trend,
        k_factor=k_factor,
        next_wave=wave,
        milestones=await queue_service.public_milestones(db, project.id),
        leaderboard=await queue_service.leaderboard(db, project.id, 5),
        recent_joins=await queue_service.recent_joins(db, project.id, 6),
        is_open=is_open,
    )


@router.post("/api/public/projects/{slug}/join", response_model=JoinOut)
async def join(slug: str, payload: JoinIn, request: Request, db: AsyncSession = Depends(get_db)):
    project = await _get_project(db, slug)
    ip = _client_ip(request)
    _rate_limit(f"join:{ip}", limit=8, window=120)

    if payload.website.strip():
        return JoinOut(status="confirmed", message="You're in.", already_joined=False)

    email = normalize_email(payload.email)
    if is_disposable(email):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Please use a permanent email address.")

    existing = (
        await db.execute(
            select(Subscriber).where(Subscriber.project_id == project.id, Subscriber.email == email)
        )
    ).scalar_one_or_none()

    if existing:
        if existing.status == "pending":
            await send_email(
                db,
                project=project,
                subscriber=existing,
                template_key="confirm",
                transactional=True,
                force=True,
            )
            await db.commit()
            return JoinOut(
                ok=True,
                status="pending",
                message="Check your inbox — we sent a fresh confirmation link.",
                needs_confirm=True,
                already_joined=True,
                ref_code=existing.ref_code,
            )
        if existing.status == "unsubscribed":
            existing.status = "confirmed"
            existing.confirmed_at = existing.confirmed_at or utcnow()
            await send_email(
                db,
                project=project,
                subscriber=existing,
                template_key="welcome",
                transactional=True,
                force=True,
            )
            await db.commit()
        pos = await queue_service.position_for(db, existing)
        return JoinOut(
            ok=True,
            status=existing.status,
            message="You're already in the loop.",
            ref_code=existing.ref_code,
            position=pos,
            referral_link=queue_service.referral_link(existing.ref_code),
            already_joined=True,
        )

    referrer = None
    ref = (payload.ref or "").strip().upper()
    if ref:
        referrer = (
            await db.execute(
                select(Subscriber).where(
                    Subscriber.project_id == project.id,
                    Subscriber.ref_code == ref,
                    Subscriber.status.in_(queue_service.ACTIVE_STATUSES),
                )
            )
        ).scalar_one_or_none()

    now = utcnow()
    # With no delivery provider configured (console mode), trapping a visitor in
    # "pending" would make the product unusable. Auto-confirm instead; as soon as
    # SMTP/Resend/Cloudflare is configured, double opt-in applies normally.
    requires_confirmation = project.double_opt_in and settings.email_provider != "console"
    sub = Subscriber(
        project_id=project.id,
        email=email,
        name=payload.name.strip()[:120],
        ref_code=new_ref_code(),
        confirm_token=new_token(24),
        status="pending" if requires_confirmation else "confirmed",
        referred_by_id=referrer.id if referrer else None,
        source=(payload.source or "direct")[:80],
        utm_source=payload.utm_source[:120],
        utm_medium=payload.utm_medium[:120],
        utm_campaign=payload.utm_campaign[:120],
        country=request.headers.get("cf-ipcountry", "")[:8],
        confirmed_at=None if requires_confirmation else now,
        created_at=now,
        updated_at=now,
    )
    db.add(sub)
    await db.flush()

    db.add(
        Event(
            project_id=project.id,
            subscriber_id=sub.id,
            type="joined",
            props={
                "source": sub.source,
                "ref": ref,
                "country": sub.country,
            },
        )
    )

    if requires_confirmation:
        await send_email(
            db,
            project=project,
            subscriber=sub,
            template_key="confirm",
            transactional=True,
            force=True,
        )
        await db.commit()
        return JoinOut(
            ok=True,
            status="pending",
            message="Almost in. Confirm your email to lock your spot.",
            ref_code=sub.ref_code,
            needs_confirm=True,
        )

    if referrer:
        await _reward_referrer(db, project, referrer, sub)
    db.add(Event(project_id=project.id, subscriber_id=sub.id, type="confirmed", props={}))
    pos = await queue_service.position_for(db, sub)
    await send_email(
        db,
        project=project,
        subscriber=sub,
        template_key="welcome",
        transactional=True,
        force=True,
        context={
            "position": pos or "—",
            "queue_size": await queue_service.queue_size(db, project.id),
        },
    )
    await db.commit()
    return JoinOut(
        ok=True,
        status="confirmed",
        message=project.success_message,
        ref_code=sub.ref_code,
        position=pos,
        referral_link=queue_service.referral_link(sub.ref_code),
    )


@router.get("/api/public/projects/{slug}/status/{code}", response_model=SubscriberStatusOut)
async def public_status(slug: str, code: str, db: AsyncSession = Depends(get_db)):
    project = await _get_project(db, slug)
    sub = (
        await db.execute(
            select(Subscriber).where(
                Subscriber.project_id == project.id, Subscriber.ref_code == code.upper()
            )
        )
    ).scalar_one_or_none()
    if not sub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found")
    payload = await queue_service.status_payload(db, project, sub)
    return SubscriberStatusOut(**payload)


@router.get("/api/public/projects/{slug}/leaderboard")
async def public_leaderboard(slug: str, db: AsyncSession = Depends(get_db)):
    project = await _get_project(db, slug)
    return {"items": await queue_service.leaderboard(db, project.id, 10)}


@router.get("/api/public/confirm/{token}")
async def confirm_get(token: str, db: AsyncSession = Depends(get_db)):
    return await _confirm(db, token)


@router.post("/api/public/confirm/{token}")
async def confirm_post(token: str, db: AsyncSession = Depends(get_db)):
    return await _confirm(db, token)


async def _confirm(db: AsyncSession, token: str) -> dict[str, Any]:
    sub = (
        await db.execute(select(Subscriber).where(Subscriber.confirm_token == token))
    ).scalar_one_or_none()
    if not sub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This confirmation link is not valid.")
    project = await db.get(Project, sub.project_id)
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")

    already = sub.status != "pending"
    if not already:
        now = utcnow()
        sub.status = "confirmed"
        sub.confirmed_at = now
        db.add(Event(project_id=project.id, subscriber_id=sub.id, type="confirmed", props={}))
        referrer = await db.get(Subscriber, sub.referred_by_id) if sub.referred_by_id else None
        if referrer:
            await _reward_referrer(db, project, referrer, sub)
        pos = await queue_service.position_for(db, sub)
        await send_email(
            db,
            project=project,
            subscriber=sub,
            template_key="welcome",
            transactional=True,
            force=True,
            context={
                "position": pos or "—",
                "queue_size": await queue_service.queue_size(db, project.id),
            },
        )
        await db.commit()

    payload = await queue_service.status_payload(db, project, sub)
    return {"ok": True, "already": already, "project_slug": project.slug, "status": payload}


@router.get("/r/{code}")
async def referral_redirect(code: str, request: Request, db: AsyncSession = Depends(get_db)):
    sub = (
        await db.execute(select(Subscriber).where(Subscriber.ref_code == code.upper()))
    ).scalar_one_or_none()
    if not sub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Referral link not found")
    project = await db.get(Project, sub.project_id)
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    db.add(
        Event(
            project_id=project.id,
            subscriber_id=sub.id,
            type="referral_click",
            props={"ref": sub.ref_code, "country": request.headers.get("cf-ipcountry", "")},
        )
    )
    await db.commit()
    return RedirectResponse(
        f"{settings.public_base_url.rstrip('/')}/w/{project.slug}?ref={sub.ref_code}",
        status_code=307,
    )


@router.get("/api/public/invite/{token}", response_model=InviteOut)
async def get_invite(token: str, db: AsyncSession = Depends(get_db)):
    member = (
        await db.execute(select(CohortMember).where(CohortMember.token == token))
    ).scalar_one_or_none()
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This invite is not valid.")
    cohort = await db.get(Cohort, member.cohort_id)
    project = await db.get(Project, cohort.project_id) if cohort else None
    sub = await db.get(Subscriber, member.subscriber_id)
    if not cohort or not project or not sub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This invite is not valid.")
    return InviteOut(
        token=token,
        project_name=project.name,
        project_slug=project.slug,
        cohort_name=cohort.name,
        wave=cohort.wave,
        seat=member.seat,
        seats=cohort.seats,
        subscriber_name=first_name(sub.name, sub.email),
        email=sub.email,
        state=member.state,
        accent=project.accent,
        headline=project.headline,
        note=cohort.note,
        opens_at=cohort.opens_at,
    )


@router.post("/api/public/invite/{token}/claim", response_model=ClaimOut)
async def claim_invite(token: str, db: AsyncSession = Depends(get_db)):
    member = (
        await db.execute(select(CohortMember).where(CohortMember.token == token))
    ).scalar_one_or_none()
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This invite is not valid.")
    cohort = await db.get(Cohort, member.cohort_id)
    project = await db.get(Project, cohort.project_id) if cohort else None
    sub = await db.get(Subscriber, member.subscriber_id)
    if not cohort or not project or not sub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This invite is not valid.")
    if cohort.status != "open":
        raise HTTPException(status.HTTP_409_CONFLICT, "This wave is not open yet.")
    if member.state == "revoked":
        raise HTTPException(status.HTTP_409_CONFLICT, "This seat was released.")

    if member.state != "claimed":
        now = utcnow()
        member.state = "claimed"
        member.claimed_at = now
        sub.status = "activated"
        sub.activated_at = sub.activated_at or now
        sub.invited_at = sub.invited_at or now
        db.add(
            Event(
                project_id=project.id,
                subscriber_id=sub.id,
                type="claimed",
                props={"cohort": cohort.name, "wave": cohort.wave, "seat": member.seat},
            )
        )
        await db.commit()

    return ClaimOut(
        ok=True,
        status="activated",
        message=f"You're in {cohort.name}. Seat {member.seat} of {cohort.seats}.",
        project_slug=project.slug,
        referral_link=queue_service.referral_link(sub.ref_code),
        next_steps=[
            "Watch your inbox — onboarding starts with the next drop.",
            "Your referral link still works. Every friend you bring compounds.",
        ],
    )


@router.post("/api/public/unsubscribe/{code}")
async def unsubscribe(code: str, db: AsyncSession = Depends(get_db)):
    sub = (
        await db.execute(select(Subscriber).where(Subscriber.ref_code == code.upper()))
    ).scalar_one_or_none()
    if not sub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found")
    sub.status = "unsubscribed"
    db.add(Event(project_id=sub.project_id, subscriber_id=sub.id, type="unsubscribed", props={}))
    await db.commit()
    return {"ok": True}

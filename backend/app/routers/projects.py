from __future__ import annotations

import csv
import io
import re

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user, get_owned_project
from app.models import Event, Milestone, NudgeRule, Project, Subscriber, User
from app.schemas import (
    ProjectCreate,
    ProjectOut,
    ProjectSummary,
    ProjectUpdate,
    SubscriberOut,
    SubscriberPage,
    SubscriberUpdate,
)
from app.services import queue as queue_service
from app.services.analytics import project_summaries
from app.services.emails import DEFAULT_RULES, ensure_templates
from app.utils import utcnow

router = APIRouter(prefix="/api/projects", tags=["projects"])

DEMO_EMAIL = "demo@waitloop.dev"
DEMO_SLUG = "waitloop"


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:60] or "waitlist"


async def _unique_slug(db: AsyncSession, base: str) -> str:
    slug = base
    n = 1
    while (await db.execute(select(func.count(Project.id)).where(Project.slug == slug))).scalar():
        n += 1
        slug = f"{base}-{n}"
    return slug


@router.get("", response_model=list[ProjectSummary])
async def list_projects(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    projects = (
        (
            await db.execute(
                select(Project).where(Project.owner_id == user.id).order_by(Project.created_at)
            )
        )
        .scalars()
        .all()
    )
    summaries = await project_summaries(db, [p.id for p in projects])
    out = []
    for p in projects:
        data = ProjectOut.model_validate(p).model_dump()
        data.update(summaries.get(p.id, {}))
        data["next_wave"] = await queue_service.next_wave(db, p.id)
        out.append(ProjectSummary(**data))
    return out


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    slug = await _unique_slug(db, _slugify(payload.slug or payload.name))
    project = Project(
        owner_id=user.id,
        slug=slug,
        name=payload.name.strip(),
        tagline=payload.tagline,
        headline=payload.headline,
        subheadline=payload.subheadline,
        accent=payload.accent,
        launch_at=payload.launch_at,
        double_opt_in=payload.double_opt_in,
        seats_total=payload.seats_total,
        referral_jump=payload.referral_jump,
    )
    db.add(project)
    await db.flush()
    await ensure_templates(db, project.id)
    for threshold, title, desc, reward, emoji in (
        (3, "Skip the line", "Jump 100 spots instantly.", "Queue boost", "↟"),
        (10, "Founding member", "A permanent founding badge.", "Founding badge", "◆"),
        (25, "Lifetime discount", "40% off any paid plan, forever.", "40% lifetime discount", "✦"),
    ):
        db.add(
            Milestone(
                project_id=project.id,
                threshold=threshold,
                title=title,
                description=desc,
                reward=reward,
                emoji=emoji,
            )
        )
    for trigger, template_key, delay, enabled in DEFAULT_RULES:
        db.add(
            NudgeRule(
                project_id=project.id,
                trigger=trigger,
                template_key=template_key,
                delay_hours=delay,
                enabled=enabled,
            )
        )
    await db.commit()
    await db.refresh(project)
    return ProjectOut.model_validate(project)


@router.get("/{slug}", response_model=ProjectOut)
async def get_project(project: Project = Depends(get_owned_project)):
    return ProjectOut.model_validate(project)


@router.patch("/{slug}", response_model=ProjectOut)
async def update_project(
    payload: ProjectUpdate,
    project: Project = Depends(get_owned_project),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = payload.model_dump(exclude_unset=True)
    if (
        project.slug == DEMO_SLUG
        and user.email == DEMO_EMAIL
        and data.get("is_published") is False
    ):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "The live demo project must stay published.",
        )
    for key, value in data.items():
        setattr(project, key, value)
    await db.commit()
    await db.refresh(project)
    return ProjectOut.model_validate(project)


@router.delete("/{slug}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project: Project = Depends(get_owned_project),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if project.slug == DEMO_SLUG and user.email == DEMO_EMAIL:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "The live demo project cannot be deleted.",
        )
    await db.delete(project)
    await db.commit()
    return None


@router.get("/{slug}/subscribers", response_model=SubscriberPage)
async def list_subscribers(
    status_filter: str | None = Query(default=None, alias="status"),
    q: str = "",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=5, le=200),
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    active_ids = (
        (
            await db.execute(
                select(Subscriber.id)
                .where(
                    Subscriber.project_id == project.id,
                    Subscriber.status.in_(queue_service.ACTIVE_STATUSES),
                )
                .order_by(Subscriber.referral_count.desc(), Subscriber.created_at.asc())
            )
        )
        .scalars()
        .all()
    )
    positions = {sid: i + 1 for i, sid in enumerate(active_ids)}

    conditions = [Subscriber.project_id == project.id]
    if status_filter and status_filter != "all":
        conditions.append(Subscriber.status == status_filter)
    if q.strip():
        needle = f"%{q.strip().lower()}%"
        conditions.append(
            or_(func.lower(Subscriber.email).like(needle), func.lower(Subscriber.name).like(needle))
        )

    total = int(
        (await db.execute(select(func.count(Subscriber.id)).where(*conditions))).scalar() or 0
    )
    rows = (
        (
            await db.execute(
                select(Subscriber)
                .where(*conditions)
                .order_by(Subscriber.created_at.desc())
                .offset((page - 1) * page_size)
                .limit(page_size)
            )
        )
        .scalars()
        .all()
    )
    items = []
    for row in rows:
        item = SubscriberOut.model_validate(row).model_dump()
        item["position"] = positions.get(row.id)
        items.append(SubscriberOut(**item))
    return SubscriberPage(items=items, total=total, page=page, page_size=page_size)


@router.patch("/{slug}/subscribers/{subscriber_id}", response_model=SubscriberOut)
async def update_subscriber(
    subscriber_id: str,
    payload: SubscriberUpdate,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    sub = await db.get(Subscriber, subscriber_id)
    if not sub or sub.project_id != project.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Subscriber not found")
    data = payload.model_dump(exclude_unset=True)
    now = utcnow()
    if "status" in data and data["status"]:
        new_status = data["status"]
        sub.status = new_status
        if new_status == "confirmed" and not sub.confirmed_at:
            sub.confirmed_at = now
        if new_status == "invited" and not sub.invited_at:
            sub.invited_at = now
        if new_status == "activated" and not sub.activated_at:
            sub.activated_at = now
        if new_status == "converted" and not sub.converted_at:
            sub.converted_at = now
        db.add(
            Event(
                project_id=project.id,
                subscriber_id=sub.id,
                type=f"status_{new_status}",
                props={"manual": True},
            )
        )
    if "revenue_cents" in data and data["revenue_cents"] is not None:
        sub.revenue_cents = data["revenue_cents"]
    if "name" in data and data["name"] is not None:
        sub.name = data["name"]
    await db.commit()
    await db.refresh(sub)
    position = await queue_service.position_for(db, sub)
    out = SubscriberOut.model_validate(sub).model_dump()
    out["position"] = position
    return SubscriberOut(**out)


@router.get("/{slug}/subscribers/export")
async def export_subscribers(
    project: Project = Depends(get_owned_project), db: AsyncSession = Depends(get_db)
):
    rows = (
        (
            await db.execute(
                select(Subscriber)
                .where(Subscriber.project_id == project.id)
                .order_by(Subscriber.created_at.desc())
            )
        )
        .scalars()
        .all()
    )
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "email",
            "name",
            "status",
            "referrals",
            "ref_code",
            "referred_by",
            "source",
            "utm_source",
            "country",
            "revenue_cents",
            "created_at",
            "confirmed_at",
            "invited_at",
            "activated_at",
            "converted_at",
        ]
    )
    for s in rows:
        writer.writerow(
            [
                s.email,
                s.name,
                s.status,
                s.referral_count,
                s.ref_code,
                s.referred_by_id or "",
                s.source,
                s.utm_source,
                s.country,
                s.revenue_cents,
                s.created_at.isoformat() if s.created_at else "",
                s.confirmed_at.isoformat() if s.confirmed_at else "",
                s.invited_at.isoformat() if s.invited_at else "",
                s.activated_at.isoformat() if s.activated_at else "",
                s.converted_at.isoformat() if s.converted_at else "",
            ]
        )
    data = "\ufeff" + buffer.getvalue()
    return StreamingResponse(
        iter([data]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{project.slug}-waitlist.csv"'},
    )


@router.get("/{slug}/activity")
async def activity(
    limit: int = Query(default=30, ge=1, le=100),
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.execute(
            select(Event, Subscriber)
            .outerjoin(Subscriber, Subscriber.id == Event.subscriber_id)
            .where(Event.project_id == project.id)
            .order_by(Event.created_at.desc())
            .limit(limit)
        )
    ).all()
    return {
        "items": [
            {
                "id": event.id,
                "type": event.type,
                "props": event.props or {},
                "created_at": event.created_at,
                "email": sub.email if sub else "",
                "name": sub.name if sub else "",
            }
            for event, sub in rows
        ]
    }

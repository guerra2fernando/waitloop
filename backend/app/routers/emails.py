from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db import get_db
from app.deps import get_owned_project
from app.models import EmailLog, EmailTemplate, NudgeRule, Project, Subscriber
from app.schemas import (
    EmailLogOut,
    RuleOut,
    RuleUpdate,
    SendTestIn,
    TemplateOut,
    TemplateUpdate,
)
from app.services import nudges as nudge_service
from app.services.emails import TRIGGER_LABELS, _shell, base_context, body_to_html, render, send_raw
from app.services.queue import position_for, queue_size

router = APIRouter(prefix="/api/projects/{slug}/emails", tags=["emails"])


@router.get("/templates", response_model=list[TemplateOut])
async def list_templates(
    project: Project = Depends(get_owned_project), db: AsyncSession = Depends(get_db)
):
    rows = (
        (
            await db.execute(
                select(EmailTemplate)
                .where(EmailTemplate.project_id == project.id)
                .order_by(EmailTemplate.key)
            )
        )
        .scalars()
        .all()
    )
    return [TemplateOut.model_validate(t) for t in rows]


@router.patch("/templates/{key}", response_model=TemplateOut)
async def update_template(
    key: str,
    payload: TemplateUpdate,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    template = (
        await db.execute(
            select(EmailTemplate).where(
                EmailTemplate.project_id == project.id, EmailTemplate.key == key
            )
        )
    ).scalar_one_or_none()
    if not template:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Template not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(template, field, value)
    await db.commit()
    await db.refresh(template)
    return TemplateOut.model_validate(template)


@router.post("/templates/{key}/preview")
async def preview_template(
    key: str,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    template = (
        await db.execute(
            select(EmailTemplate).where(
                EmailTemplate.project_id == project.id, EmailTemplate.key == key
            )
        )
    ).scalar_one_or_none()
    if not template:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Template not found")

    sub = (
        await db.execute(
            select(Subscriber)
            .where(Subscriber.project_id == project.id)
            .order_by(Subscriber.referral_count.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    if not sub:
        raise HTTPException(status.HTTP_409_CONFLICT, "Add a subscriber first")

    pos = await position_for(db, sub)
    size = await queue_size(db, project.id)
    ctx = base_context(project, sub)
    ctx.update(
        {
            "position": pos or "—",
            "queue_size": size,
            "cohort_name": "Founding 100",
            "wave": 1,
            "seat": 12,
            "seats": 100,
            "invite_url": f"{settings.public_base_url}/invite/preview",
            "milestone_title": "Founding member",
            "milestone_threshold": 10,
            "milestone_description": "A permanent founding badge on your profile.",
            "milestone_reward": "Founding badge",
            "friend_name": "Maya",
            "days": 14,
            "first_milestone_threshold": 3,
            "first_milestone_title": "Skip the line",
        }
    )
    subject = render(template.subject, ctx)
    text = render(template.body, ctx)
    return {
        "subject": subject,
        "text": text,
        "html": _shell(project, body_to_html(text), ctx["unsubscribe_url"]),
    }


@router.get("/rules", response_model=list[dict])
async def list_rules(
    project: Project = Depends(get_owned_project), db: AsyncSession = Depends(get_db)
):
    rows = (
        (
            await db.execute(
                select(NudgeRule)
                .where(NudgeRule.project_id == project.id)
                .order_by(NudgeRule.trigger)
            )
        )
        .scalars()
        .all()
    )
    out = []
    for rule in rows:
        data = RuleOut.model_validate(rule).model_dump()
        data["label"] = TRIGGER_LABELS.get(rule.trigger, rule.trigger)
        out.append(data)
    return out


@router.patch("/rules/{rule_id}", response_model=RuleOut)
async def update_rule(
    rule_id: str,
    payload: RuleUpdate,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    rule = await db.get(NudgeRule, rule_id)
    if not rule or rule.project_id != project.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Rule not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(rule, field, value)
    await db.commit()
    await db.refresh(rule)
    return RuleOut.model_validate(rule)


@router.get("/outbox", response_model=list[EmailLogOut])
async def outbox(
    limit: int = Query(default=50, ge=1, le=200),
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        (
            await db.execute(
                select(EmailLog)
                .where(EmailLog.project_id == project.id)
                .order_by(EmailLog.created_at.desc())
                .limit(limit)
            )
        )
        .scalars()
        .all()
    )
    return [EmailLogOut.model_validate(row) for row in rows]


@router.post("/test", response_model=EmailLogOut)
async def send_test(
    payload: SendTestIn,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    template = (
        await db.execute(
            select(EmailTemplate).where(
                EmailTemplate.project_id == project.id, EmailTemplate.key == payload.template_key
            )
        )
    ).scalar_one_or_none()
    if not template:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Template not found")
    sub = (
        await db.execute(select(Subscriber).where(Subscriber.project_id == project.id).limit(1))
    ).scalar_one_or_none()
    ctx = base_context(project, sub) if sub else {}
    ctx.update(
        {
            "first_name": "Alex",
            "name": "Alex",
            "position": 412,
            "queue_size": 1840,
            "cohort_name": "Founding 100",
            "wave": 1,
            "seat": 12,
            "seats": 100,
            "invite_url": f"{settings.public_base_url}/invite/preview",
            "milestone_title": "Founding member",
            "milestone_threshold": 10,
            "milestone_description": "A permanent founding badge.",
            "milestone_reward": "Founding badge",
            "friend_name": "Maya",
            "days": 14,
            "first_milestone_threshold": 3,
            "first_milestone_title": "Skip the line",
            "referral_link": f"{settings.public_base_url}/r/DEMO123",
        }
    )
    subject = render(template.subject, ctx)
    text = render(template.body, ctx)
    log = await send_raw(
        db,
        project=project,
        to_email=payload.to,
        subject=subject,
        body=text,
        template_key=f"test:{payload.template_key}",
    )
    await db.commit()
    await db.refresh(log)
    return EmailLogOut.model_validate(log)


@router.post("/run", response_model=list[dict])
async def run_nudges(
    dry_run: bool = False,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    results = await nudge_service.run_project(db, project, dry_run=dry_run)
    await db.commit()
    return results

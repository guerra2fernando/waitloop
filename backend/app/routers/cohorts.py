from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db import get_db
from app.deps import get_owned_project
from app.models import Cohort, CohortMember, Event, Project, Subscriber
from app.schemas import (
    CohortCreate,
    CohortDetail,
    CohortMemberOut,
    CohortOut,
    CohortUpdate,
    SubscriberOut,
)
from app.services.emails import send_email
from app.utils import new_token, utcnow

router = APIRouter(prefix="/api/projects/{slug}/cohorts", tags=["cohorts"])


async def _cohort_counts(db: AsyncSession, cohort_id: str) -> tuple[int, int]:
    filled = int(
        (
            await db.execute(
                select(func.count(CohortMember.id)).where(CohortMember.cohort_id == cohort_id)
            )
        ).scalar()
        or 0
    )
    claimed = int(
        (
            await db.execute(
                select(func.count(CohortMember.id)).where(
                    CohortMember.cohort_id == cohort_id, CohortMember.state == "claimed"
                )
            )
        ).scalar()
        or 0
    )
    return filled, claimed


async def _cohort_out(db: AsyncSession, cohort: Cohort) -> CohortOut:
    filled, claimed = await _cohort_counts(db, cohort.id)
    data = CohortOut.model_validate(cohort).model_dump()
    data["filled"] = filled
    data["claimed"] = claimed
    return CohortOut(**data)


async def _owned_cohort(cohort_id: str, project: Project, db: AsyncSession) -> Cohort:
    cohort = await db.get(Cohort, cohort_id)
    if not cohort or cohort.project_id != project.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Cohort not found")
    return cohort


@router.get("", response_model=list[CohortOut])
async def list_cohorts(
    project: Project = Depends(get_owned_project), db: AsyncSession = Depends(get_db)
):
    cohorts = (
        (
            await db.execute(
                select(Cohort).where(Cohort.project_id == project.id).order_by(Cohort.wave)
            )
        )
        .scalars()
        .all()
    )
    return [await _cohort_out(db, c) for c in cohorts]


@router.post("", response_model=CohortOut, status_code=status.HTTP_201_CREATED)
async def create_cohort(
    payload: CohortCreate,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    wave = payload.wave
    if wave is None:
        wave = (
            int(
                (
                    await db.execute(
                        select(func.coalesce(func.max(Cohort.wave), 0)).where(
                            Cohort.project_id == project.id
                        )
                    )
                ).scalar()
                or 0
            )
            + 1
        )
    exists = (
        await db.execute(
            select(func.count(Cohort.id)).where(
                Cohort.project_id == project.id, Cohort.wave == wave
            )
        )
    ).scalar()
    if exists:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Wave {wave} already exists")
    cohort = Cohort(
        project_id=project.id,
        name=payload.name.strip(),
        seats=payload.seats,
        wave=wave,
        note=payload.note,
        opens_at=payload.opens_at,
        closes_at=payload.closes_at,
    )
    db.add(cohort)
    await db.commit()
    await db.refresh(cohort)
    return await _cohort_out(db, cohort)


@router.get("/{cohort_id}", response_model=CohortDetail)
async def get_cohort(
    cohort_id: str,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    cohort = await _owned_cohort(cohort_id, project, db)
    base = await _cohort_out(db, cohort)
    members = (
        (
            await db.execute(
                select(CohortMember)
                .where(CohortMember.cohort_id == cohort.id)
                .order_by(CohortMember.seat)
            )
        )
        .scalars()
        .all()
    )
    member_out = []
    for m in members:
        sub = await db.get(Subscriber, m.subscriber_id)
        member_out.append(
            CohortMemberOut(
                id=m.id,
                subscriber_id=m.subscriber_id,
                seat=m.seat,
                state=m.state,
                invited_at=m.invited_at,
                claimed_at=m.claimed_at,
                subscriber=SubscriberOut.model_validate(sub) if sub else None,
            )
        )
    data = base.model_dump()
    data["members"] = member_out
    return CohortDetail(**data)


@router.patch("/{cohort_id}", response_model=CohortOut)
async def update_cohort(
    cohort_id: str,
    payload: CohortUpdate,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    cohort = await _owned_cohort(cohort_id, project, db)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(cohort, key, value)
    if payload.status == "open" and not cohort.opens_at:
        cohort.opens_at = utcnow()
    await db.commit()
    await db.refresh(cohort)
    return await _cohort_out(db, cohort)


@router.delete("/{cohort_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_cohort(
    cohort_id: str,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    cohort = await _owned_cohort(cohort_id, project, db)
    await db.delete(cohort)
    await db.commit()
    return None


@router.post("/{cohort_id}/open", response_model=CohortOut)
async def open_cohort(
    cohort_id: str,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    cohort = await _owned_cohort(cohort_id, project, db)
    cohort.status = "open"
    cohort.opens_at = cohort.opens_at or utcnow()
    await db.commit()
    await db.refresh(cohort)
    return await _cohort_out(db, cohort)


@router.post("/{cohort_id}/close", response_model=CohortOut)
async def close_cohort(
    cohort_id: str,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    cohort = await _owned_cohort(cohort_id, project, db)
    cohort.status = "closed"
    cohort.closes_at = cohort.closes_at or utcnow()
    await db.commit()
    await db.refresh(cohort)
    return await _cohort_out(db, cohort)


@router.post("/{cohort_id}/fill", response_model=CohortOut)
async def fill_cohort(
    cohort_id: str,
    limit: int | None = Query(default=None, ge=1),
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    cohort = await _owned_cohort(cohort_id, project, db)
    # exclude anyone already in a cohort of this project
    in_any = set(
        (
            await db.execute(
                select(CohortMember.subscriber_id)
                .join(Cohort, Cohort.id == CohortMember.cohort_id)
                .where(Cohort.project_id == project.id)
            )
        )
        .scalars()
        .all()
    )
    filled, _ = await _cohort_counts(db, cohort.id)
    remaining = max(0, cohort.seats - filled)
    take = min(remaining, limit) if limit else remaining
    if take <= 0:
        return await _cohort_out(db, cohort)

    candidates = (
        (
            await db.execute(
                select(Subscriber)
                .where(
                    Subscriber.project_id == project.id,
                    Subscriber.status.in_(("confirmed", "invited")),
                    Subscriber.id.notin_(in_any or {""}),
                )
                .order_by(Subscriber.referral_count.desc(), Subscriber.created_at.asc())
                .limit(take)
            )
        )
        .scalars()
        .all()
    )
    next_seat = filled + 1
    for sub in candidates:
        db.add(
            CohortMember(
                cohort_id=cohort.id,
                subscriber_id=sub.id,
                token=new_token(24),
                seat=next_seat,
                state="invited",
            )
        )
        next_seat += 1
    await db.commit()
    return await _cohort_out(db, cohort)


@router.post("/{cohort_id}/send", response_model=dict)
async def send_invites(
    cohort_id: str,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    cohort = await _owned_cohort(cohort_id, project, db)
    members = (
        (
            await db.execute(
                select(CohortMember)
                .where(CohortMember.cohort_id == cohort.id, CohortMember.state == "invited")
                .order_by(CohortMember.seat)
            )
        )
        .scalars()
        .all()
    )
    sent = 0
    skipped = 0
    for member in members:
        sub = await db.get(Subscriber, member.subscriber_id)
        if not sub or sub.status == "unsubscribed":
            skipped += 1
            continue
        if member.invited_at is not None:
            skipped += 1
            continue
        log = await send_email(
            db,
            project=project,
            subscriber=sub,
            template_key="invite",
            transactional=True,
            force=True,
            context={
                "cohort_name": cohort.name,
                "wave": cohort.wave,
                "seat": member.seat,
                "seats": cohort.seats,
                "invite_url": f"{settings.public_base_url.rstrip('/')}/invite/{member.token}",
            },
        )
        if log and log.status in ("sent", "logged"):
            member.invited_at = utcnow()
            sub.status = "invited" if sub.status in ("confirmed", "pending") else sub.status
            sub.invited_at = sub.invited_at or utcnow()
            db.add(
                Event(
                    project_id=project.id,
                    subscriber_id=sub.id,
                    type="invited",
                    props={"cohort": cohort.name, "wave": cohort.wave, "seat": member.seat},
                )
            )
            sent += 1
        else:
            skipped += 1
    await db.commit()
    return {"sent": sent, "skipped": skipped, "seats": cohort.seats}


@router.post("/{cohort_id}/release", response_model=dict)
async def release_unclaimed(
    cohort_id: str,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    """Release unclaimed seats back into the queue and pull the next people in."""
    cohort = await _owned_cohort(cohort_id, project, db)
    members = (
        (
            await db.execute(
                select(CohortMember).where(
                    CohortMember.cohort_id == cohort.id,
                    CohortMember.state == "invited",
                    CohortMember.invited_at.is_not(None),
                )
            )
        )
        .scalars()
        .all()
    )
    released = 0
    for member in members:
        member.state = "revoked"
        released += 1
    await db.commit()
    return {"released": released}

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_owned_project
from app.models import Milestone, Project
from app.schemas import MilestoneCreate, MilestoneOut, MilestoneUpdate

router = APIRouter(prefix="/api/projects/{slug}/milestones", tags=["milestones"])


@router.get("", response_model=list[MilestoneOut])
async def list_milestones(
    project: Project = Depends(get_owned_project), db: AsyncSession = Depends(get_db)
):
    rows = (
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
    return [MilestoneOut.model_validate(m) for m in rows]


@router.post("", response_model=MilestoneOut, status_code=status.HTTP_201_CREATED)
async def create_milestone(
    payload: MilestoneCreate,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    milestone = Milestone(project_id=project.id, **payload.model_dump())
    db.add(milestone)
    await db.commit()
    await db.refresh(milestone)
    return MilestoneOut.model_validate(milestone)


@router.patch("/{milestone_id}", response_model=MilestoneOut)
async def update_milestone(
    milestone_id: str,
    payload: MilestoneUpdate,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    milestone = await db.get(Milestone, milestone_id)
    if not milestone or milestone.project_id != project.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Milestone not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(milestone, key, value)
    await db.commit()
    await db.refresh(milestone)
    return MilestoneOut.model_validate(milestone)


@router.delete("/{milestone_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_milestone(
    milestone_id: str,
    project: Project = Depends(get_owned_project),
    db: AsyncSession = Depends(get_db),
):
    milestone = await db.get(Milestone, milestone_id)
    if not milestone or milestone.project_id != project.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Milestone not found")
    await db.delete(milestone)
    await db.commit()
    return None

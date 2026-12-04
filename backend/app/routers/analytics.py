from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_owned_project
from app.models import Project
from app.schemas import AnalyticsOverview
from app.services.analytics import overview

router = APIRouter(prefix="/api/projects/{slug}/analytics", tags=["analytics"])


@router.get("", response_model=AnalyticsOverview)
async def analytics(
    project: Project = Depends(get_owned_project), db: AsyncSession = Depends(get_db)
):
    return AnalyticsOverview(**await overview(db, project))

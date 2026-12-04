from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from app.config import settings
from app.db import SessionLocal, init_db
from app.models import Project
from app.routers import analytics, auth, cohorts, emails, milestones, projects, public
from app.services import nudges as nudge_service
from app.services.emails import ensure_templates
from app.services.seed import seed_demo

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("waitloop")


async def _nudge_loop() -> None:
    while True:
        try:
            await asyncio.sleep(settings.nudge_interval_seconds)
            async with SessionLocal() as db:
                result = await nudge_service.run_all(db)
                await db.commit()
                if result:
                    logger.info("nudge sweep: %s", result)
        except asyncio.CancelledError:
            raise
        except Exception as exc:  # pragma: no cover
            logger.warning("nudge sweep failed: %s", exc)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    async with SessionLocal() as db:
        if settings.seed_demo:
            await seed_demo(db)
        # Backfill templates for projects created before template seeding existed.
        projects = (await db.execute(select(Project))).scalars().all()
        for project in projects:
            await ensure_templates(db, project.id)
        await db.commit()

    task = None
    if settings.nudge_enabled:
        task = asyncio.create_task(_nudge_loop())
    yield
    if task:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="Waitloop API",
    version="0.1.0",
    description=(
        "A waitlist that grows itself: referral queue jumps, invite waves, milestone drops."
    ),
    lifespan=lifespan,
    # FastAPI 0.165 ships native telemetry that currently conflicts with the
    # bundled OpenTelemetry API. We do our own logging, so disable all of it.
    telemetry={"tracing": False, "metrics": False, "logs": False},
)

if settings.cors_origin_list:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(cohorts.router)
app.include_router(milestones.router)
app.include_router(emails.router)
app.include_router(analytics.router)
app.include_router(public.router)


@app.get("/health")
async def health():
    return {"ok": True, "service": "waitloop-api", "env": settings.env}


@app.get("/api")
async def api_root():
    return {
        "name": "Waitloop API",
        "version": "0.1.0",
        "docs": "/docs",
    }

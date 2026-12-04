import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{tempfile.gettempdir()}/waitloop_test.db"
os.environ["SEED_DEMO"] = "true"
os.environ["NUDGE_ENABLED"] = "false"
os.environ["COOKIE_SECURE"] = "false"
# Non-console provider => double opt-in is exercised. Without an API key the
# delivery layer falls back to the outbox, so the test stays hermetic.
os.environ["EMAIL_PROVIDER"] = "resend"

import pytest
from fastapi.testclient import TestClient


@pytest.fixture(scope="module")
def client():
    db_path = tempfile.gettempdir() + "/waitloop_test.db"
    if os.path.exists(db_path):
        os.remove(db_path)
    from app.main import app

    with TestClient(app) as c:
        yield c


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["ok"] is True


def test_public_project(client):
    r = client.get("/api/public/projects/waitloop")
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["name"] == "Waitloop"
    assert data["confirmed_count"] > 0
    assert len(data["milestones"]) >= 3
    assert len(data["leaderboard"]) > 0


def test_join_and_status(client):
    r = client.post(
        "/api/public/projects/waitloop/join",
        json={"email": "newperson@example.com", "name": "New Person", "ref": ""},
    )
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["needs_confirm"] is True

    # find confirm token from db
    from app.db import SessionLocal
    from app.models import Subscriber
    from sqlalchemy import select
    import asyncio

    async def fetch():
        async with SessionLocal() as db:
            return (
                await db.execute(select(Subscriber).where(Subscriber.email == "newperson@example.com"))
            ).scalar_one()

    sub = asyncio.run(fetch())
    r = client.post(f"/api/public/confirm/{sub.confirm_token}")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["ok"] is True
    assert body["status"]["position"] is not None

    r = client.get(f"/api/public/projects/waitloop/status/{sub.ref_code}")
    assert r.status_code == 200
    assert r.json()["referral_link"].endswith(sub.ref_code)


def test_referral_moves_referrer(client):
    from app.db import SessionLocal
    from app.models import Subscriber
    from sqlalchemy import select
    import asyncio

    async def fetch(email):
        async with SessionLocal() as db:
            return (
                await db.execute(select(Subscriber).where(Subscriber.email == email))
            ).scalar_one()

    referrer = asyncio.run(fetch("newperson@example.com"))
    before = referrer.referral_count

    r = client.post(
        "/api/public/projects/waitloop/join",
        json={"email": "friend@example.com", "name": "Friend", "ref": referrer.ref_code},
    )
    assert r.status_code == 200, r.text

    async def fetch2():
        async with SessionLocal() as db:
            return (
                await db.execute(select(Subscriber).where(Subscriber.email == "friend@example.com"))
            ).scalar_one()

    friend = asyncio.run(fetch2())
    client.post(f"/api/public/confirm/{friend.confirm_token}")

    after = asyncio.run(fetch("newperson@example.com"))
    assert after.referral_count == before + 1


def test_auth_and_dashboard(client):
    r = client.post(
        "/api/auth/login", json={"email": "demo@waitloop.dev", "password": "waitloop"}
    )
    assert r.status_code == 200, r.text
    assert "waitloop_session" in r.cookies

    r = client.get("/api/projects")
    assert r.status_code == 200, r.text
    projects = r.json()
    assert len(projects) >= 2
    assert projects[0]["waitlist_count"] > 0

    slug = projects[0]["slug"]
    r = client.get(f"/api/projects/{slug}/analytics")
    assert r.status_code == 200, r.text
    a = r.json()
    assert a["waitlist"] > 0
    assert len(a["series"]) == 31
    assert a["k_factor"] >= 0

    r = client.get(f"/api/projects/{slug}/subscribers")
    assert r.status_code == 200, r.text
    assert r.json()["total"] > 0

    r = client.get(f"/api/projects/{slug}/cohorts")
    assert r.status_code == 200, r.text

    r = client.get(f"/api/projects/{slug}/emails/templates")
    assert r.status_code == 200, r.text
    assert len(r.json()) >= 9

    r = client.get(f"/api/projects/{slug}/milestones")
    assert r.status_code == 200, r.text

    r = client.get(f"/api/projects/{slug}/activity")
    assert r.status_code == 200, r.text


def test_demo_project_is_protected(client):
    client.post("/api/auth/login", json={"email": "demo@waitloop.dev", "password": "waitloop"})
    r = client.delete("/api/projects/waitloop")
    assert r.status_code == 403, r.text
    r = client.patch("/api/projects/waitloop", json={"is_published": False})
    assert r.status_code == 403, r.text


def test_cohort_fill_send_open_claim(client):
    client.post("/api/auth/login", json={"email": "demo@waitloop.dev", "password": "waitloop"})
    r = client.post(
        "/api/projects/waitloop/cohorts",
        json={"name": "Test Wave", "seats": 5},
    )
    assert r.status_code == 201, r.text
    cohort = r.json()

    r = client.post(f"/api/projects/waitloop/cohorts/{cohort['id']}/fill")
    assert r.status_code == 200, r.text
    assert r.json()["filled"] == 5

    r = client.post(f"/api/projects/waitloop/cohorts/{cohort['id']}/open")
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "open"

    r = client.post(f"/api/projects/waitloop/cohorts/{cohort['id']}/send")
    assert r.status_code == 200, r.text
    assert r.json()["sent"] == 5

    detail = client.get(f"/api/projects/waitloop/cohorts/{cohort['id']}").json()
    token = detail["members"][0]["subscriber_id"]
    # invite token is not exposed in admin detail; fetch from db
    from app.db import SessionLocal
    from app.models import CohortMember
    from sqlalchemy import select
    import asyncio

    async def fetch():
        async with SessionLocal() as db:
            return (
                await db.execute(
                    select(CohortMember).where(CohortMember.cohort_id == cohort["id"])
                )
            ).scalars().first()

    member = asyncio.run(fetch())
    r = client.get(f"/api/public/invite/{member.token}")
    assert r.status_code == 200, r.text
    assert r.json()["cohort_name"] == "Test Wave"

    r = client.post(f"/api/public/invite/{member.token}/claim")
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "activated"

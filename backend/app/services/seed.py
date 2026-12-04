"""Seed a believable demo workspace so a fresh install is never an empty shell."""

from __future__ import annotations

import random
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    Cohort,
    CohortMember,
    EmailLog,
    Event,
    Milestone,
    MilestoneUnlock,
    NudgeRule,
    Project,
    Subscriber,
    User,
)
from app.security import hash_password
from app.services.emails import DEFAULT_RULES, ensure_templates
from app.utils import new_ref_code, new_token, utcnow

FIRST_NAMES = [
    "Maya",
    "Theo",
    "Ari",
    "Nina",
    "Jonas",
    "Iris",
    "Kai",
    "Lena",
    "Milo",
    "Zara",
    "Owen",
    "Sofia",
    "Ezra",
    "Hana",
    "Luca",
    "Ada",
    "Noah",
    "Freya",
    "Ravi",
    "Elin",
    "Tomas",
    "Cleo",
    "Idris",
    "June",
    "Felix",
    "Amara",
    "Sami",
    "Ruth",
    "Otto",
    "Noor",
]
LAST_NAMES = [
    "Chen",
    "Alvarez",
    "Okafor",
    "Lindqvist",
    "Haddad",
    "Moreau",
    "Patel",
    "Kim",
    "Novak",
    "Silva",
    "Berg",
    "Rossi",
    "Tanaka",
    "Mensah",
    "Kowalski",
    "Fischer",
]
COUNTRIES = ["US", "GB", "DE", "FR", "NL", "SE", "CA", "BR", "IN", "JP", "AU", "ES"]
SOURCES = ["direct", "twitter", "linkedin", "producthunt", "newsletter", "friend", "indiehackers"]

MILESTONES = [
    (3, "Skip the line", "Jump 100 spots instantly.", "Queue boost", "↟"),
    (10, "Founding member", "A permanent founding badge on your profile.", "Founding badge", "◆"),
    (25, "Lifetime discount", "40% off any paid plan, forever.", "40% lifetime discount", "✦"),
    (
        50,
        "Inner circle",
        "A direct line to the founders and early builds.",
        "Founder AMA access",
        "◎",
    ),
]


async def seed_demo(db: AsyncSession) -> None:
    existing = (await db.execute(select(func.count(User.id)))).scalar() or 0
    if existing:
        return

    rng = random.Random(42)
    now = utcnow()

    demo = User(
        email="demo@waitloop.dev",
        name="Demo Operator",
        password_hash=hash_password("waitloop"),
    )
    db.add(demo)
    await db.flush()

    waitloop = Project(
        owner_id=demo.id,
        slug="waitloop",
        name="Waitloop",
        tagline="The waitlist that grows itself.",
        description=(
            "A private growth loop for early-access products. Referral queue jumps, invite "
            "waves, milestone drops and lifecycle nudges that keep demand warm until launch."
        ),
        headline="The waitlist that grows itself.",
        subheadline=(
            "Join the loop. Every friend who joins through your link moves you up the queue — "
            "not by a little. By everyone with fewer invites."
        ),
        success_message="You're in the loop. Share your link to jump the queue.",
        accent="#C6FF4F",
        launch_at=now + timedelta(days=21),
        seats_total=1000,
        referral_jump=50,
        website="https://waitloop.lengrowth.com",
        brand_note="A private growth loop for early-access products.",
    )
    db.add(waitloop)

    orbit = Project(
        owner_id=demo.id,
        slug="orbit-notes",
        name="Orbit Notes",
        tagline="A calmer place for your team's decisions.",
        description="Meeting notes that turn into decisions, owners and follow-ups.",
        headline="Decisions deserve a paper trail.",
        subheadline="Orbit turns messy calls into a decision log your team actually reads.",
        success_message="You're on the list. Bring two teammates to move up.",
        accent="#FF5C35",
        launch_at=now + timedelta(days=40),
        seats_total=500,
        referral_jump=25,
        brand_note="Private beta · autumn",
    )
    db.add(orbit)
    await db.flush()

    for project in (waitloop, orbit):
        await ensure_templates(db, project.id)
        for threshold, title, desc, reward, emoji in MILESTONES:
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
    await db.flush()

    async def make_people(project: Project, count: int, days: int) -> list[Subscriber]:
        subs: list[Subscriber] = []
        for i in range(count):
            first = rng.choice(FIRST_NAMES)
            last = rng.choice(LAST_NAMES)
            email = f"{first.lower()}.{last.lower()}{i}@example.com"
            created = now - timedelta(
                days=rng.uniform(0, days), hours=rng.uniform(0, 23), minutes=rng.uniform(0, 59)
            )
            sub = Subscriber(
                project_id=project.id,
                email=email,
                name=f"{first} {last}",
                ref_code=new_ref_code(),
                confirm_token=new_token(24),
                status="confirmed",
                source=rng.choice(SOURCES),
                utm_source=rng.choice(SOURCES),
                country=rng.choice(COUNTRIES),
                created_at=created,
                updated_at=created,
                confirmed_at=created + timedelta(minutes=rng.uniform(2, 90)),
            )
            subs.append(sub)
            db.add(sub)
        await db.flush()
        return subs

    async def wire_referrals(subs: list[Subscriber], share: float) -> None:
        for sub in subs:
            if rng.random() > share:
                continue
            # prefer referrers with more referrals (rich get richer), plus early joiners
            candidates = [s for s in subs if s.created_at < sub.created_at]
            if not candidates:
                continue
            weights = [
                1 + (s.referral_count * 3) + (1 if s.created_at < now - timedelta(days=20) else 0)
                for s in candidates
            ]
            ref = rng.choices(candidates, weights=weights, k=1)[0]
            sub.referred_by_id = ref.id
            ref.referral_count += 1
            db.add(
                Event(
                    project_id=sub.project_id,
                    subscriber_id=sub.id,
                    type="referral_joined",
                    props={"referrer": ref.ref_code},
                    created_at=sub.created_at,
                )
            )
        await db.flush()

    wl_subs = await make_people(waitloop, 264, 34)
    await wire_referrals(wl_subs, 0.46)

    orbit_subs = await make_people(orbit, 118, 22)
    await wire_referrals(orbit_subs, 0.34)

    # statuses: mostly waiting, a slice invited / activated / converted
    for _project, subs in ((waitloop, wl_subs), (orbit, orbit_subs)):
        rng.shuffle(subs)
        n = len(subs)
        for idx, sub in enumerate(subs):
            if idx < max(1, int(n * 0.04)):
                sub.status = "pending"
                sub.confirmed_at = None
            elif idx < int(n * 0.16):
                sub.status = "invited"
                sub.invited_at = sub.confirmed_at + timedelta(days=rng.uniform(1, 8))
            elif idx < int(n * 0.205):
                sub.status = "activated"
                sub.invited_at = sub.confirmed_at + timedelta(days=rng.uniform(1, 6))
                sub.activated_at = sub.invited_at + timedelta(hours=rng.uniform(2, 60))
            elif idx < int(n * 0.225):
                sub.status = "converted"
                sub.invited_at = sub.confirmed_at + timedelta(days=rng.uniform(1, 5))
                sub.activated_at = sub.invited_at + timedelta(hours=rng.uniform(2, 40))
                sub.converted_at = sub.activated_at + timedelta(days=rng.uniform(1, 4))
                sub.revenue_cents = rng.choice([1900, 2900, 4900, 9900])
            elif idx < int(n * 0.235):
                sub.status = "unsubscribed"
            # the demo workspace starts inside the suppression window so the
            # lifecycle engine does not blast seeded addresses on first boot
            sub.last_email_at = now
            sub.email_day = now.strftime("%Y-%m-%d")
            sub.emails_sent_today = rng.randint(0, 1)

    # events for joins/confirms
    for project, subs in ((waitloop, wl_subs), (orbit, orbit_subs)):
        for sub in subs:
            db.add(
                Event(
                    project_id=project.id,
                    subscriber_id=sub.id,
                    type="joined",
                    props={"source": sub.source},
                    created_at=sub.created_at,
                )
            )
            if sub.confirmed_at:
                db.add(
                    Event(
                        project_id=project.id,
                        subscriber_id=sub.id,
                        type="confirmed",
                        props={},
                        created_at=sub.confirmed_at,
                    )
                )

    # milestone unlocks derived from referral counts
    milestones = (
        (
            await db.execute(
                select(Milestone)
                .where(Milestone.project_id == waitloop.id)
                .order_by(Milestone.threshold)
            )
        )
        .scalars()
        .all()
    )
    for sub in wl_subs:
        for m in milestones:
            if sub.referral_count >= m.threshold:
                db.add(
                    MilestoneUnlock(
                        milestone_id=m.id,
                        subscriber_id=sub.id,
                        unlocked_at=sub.confirmed_at or sub.created_at,
                        notified_at=sub.confirmed_at or sub.created_at,
                    )
                )

    # cohorts
    top = sorted(wl_subs, key=lambda s: (-s.referral_count, s.created_at))[:84]
    founding = Cohort(
        project_id=waitloop.id,
        name="Founding 100",
        wave=1,
        seats=100,
        status="open",
        note="The first hundred get lifetime pricing and a direct line to the build.",
        opens_at=now - timedelta(days=6),
        closes_at=now + timedelta(days=9),
    )
    db.add(founding)
    await db.flush()
    for seat, sub in enumerate(top, start=1):
        member = CohortMember(
            cohort_id=founding.id,
            subscriber_id=sub.id,
            token=new_token(24),
            seat=seat,
            state="invited",
            invited_at=now - timedelta(days=rng.uniform(1, 5)),
        )
        if rng.random() < 0.42:
            member.state = "claimed"
            member.claimed_at = member.invited_at + timedelta(hours=rng.uniform(2, 40))
            sub.status = "activated" if sub.status in ("confirmed", "invited") else sub.status
            sub.activated_at = sub.activated_at or member.claimed_at
            db.add(
                Event(
                    project_id=waitloop.id,
                    subscriber_id=sub.id,
                    type="claimed",
                    props={"cohort": founding.name, "seat": seat},
                    created_at=member.claimed_at,
                )
            )
        db.add(member)

    wave2 = Cohort(
        project_id=waitloop.id,
        name="Wave 02 — The Loop",
        wave=2,
        seats=250,
        status="draft",
        note="Opens when Founding 100 fills. Referral rank decides who gets the first seats.",
        opens_at=now + timedelta(days=10),
    )
    db.add(wave2)

    orbit_wave = Cohort(
        project_id=orbit.id,
        name="Orbit private beta",
        wave=1,
        seats=50,
        status="open",
        note="Small on purpose. One team per workspace.",
        opens_at=now - timedelta(days=3),
    )
    db.add(orbit_wave)

    # a believable outbox history (console provider)
    email_subjects = {
        "welcome": "You're #{{ position }} in line. Here's the shortcut.",
        "nudge_24h": "One share. {{ jump }} spots.",
        "invite": "Your {{ project_name }} invite is ready",
        "referral_joined": "A friend just joined because of you",
        "milestone": "Unlocked: Founding member",
        "confirm": "One click and you're in the loop",
    }
    for sub in wl_subs[:26] + orbit_subs[:10]:
        key = rng.choice(list(email_subjects.keys()))
        project_name = "Waitloop" if sub.project_id == waitloop.id else "Orbit Notes"
        db.add(
            EmailLog(
                project_id=sub.project_id,
                subscriber_id=sub.id,
                template_key=key,
                subject=email_subjects[key]
                .replace("{{ project_name }}", project_name)
                .replace("{{ position }}", str(rng.randint(50, 900)))
                .replace("{{ jump }}", str(rng.choice([25, 50]))),
                to_email=sub.email,
                status="logged",
                provider="console",
                created_at=now
                - timedelta(
                    days=rng.uniform(0, 9), hours=rng.uniform(0, 23), minutes=rng.uniform(0, 59)
                ),
            )
        )

    await db.commit()

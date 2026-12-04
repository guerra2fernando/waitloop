from __future__ import annotations

import logging
from datetime import UTC
from typing import Any

import httpx
from jinja2 import Template
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import EmailLog, EmailTemplate, Project, Subscriber
from app.utils import first_name, utcnow

logger = logging.getLogger("waitloop.email")


DEFAULT_TEMPLATES: dict[str, dict[str, str]] = {
    "confirm": {
        "name": "Confirm your email",
        "subject": "One click and you're in the loop",
        "body": """Hey {{ first_name }},

You're one click away from a spot on the {{ project_name }} waitlist.

Confirm your email and we'll lock in your place:
{{ confirm_url }}

Everyone you invite after that moves you up the queue — permanently.

— {{ project_name }}""",
    },
    "welcome": {
        "name": "Welcome / your position",
        "subject": "You're #{{ position }} in line. Here's the shortcut.",
        "body": """Hey {{ first_name }},

You're in. Right now you're #{{ position }} of {{ queue_size }}.

There is exactly one lever: your link.
{{ referral_link }}

Every person who joins through it moves you above everyone with fewer invites. Not a raffle. A queue you can climb.

Your first milestone is {{ first_milestone_threshold }} invites — {{ first_milestone_title }}.

— {{ project_name }}""",
    },
    "referral_joined": {
        "name": "Referral joined",
        "subject": "{{ friend_name }} just joined because of you",
        "body": """{{ friend_name }} joined {{ project_name }} through your link.

You're now at {{ referral_count }} referral{{ referral_count == 1 and "" or "s" }} and sitting at #{{ position }}.

Keep the loop turning: {{ referral_link }}""",
    },
    "milestone": {
        "name": "Milestone unlocked",
        "subject": "Unlocked: {{ milestone_title }}",
        "body": """{{ first_name }}, you just unlocked {{ milestone_title }}.

{{ milestone_description }}

Your reward: {{ milestone_reward }}

You're at {{ referral_count }} referrals and #{{ position }} in the queue.
Keep going: {{ referral_link }}""",
    },
    "invite": {
        "name": "Cohort invite",
        "subject": "Your {{ project_name }} invite is ready",
        "body": """{{ first_name }}, your seat is open.

{{ cohort_name }} · wave {{ wave }} · seat {{ seat }} of {{ seats }}.

This wave is deliberately small. Claim your seat before it closes:
{{ invite_url }}

— {{ project_name }}""",
    },
    "nudge_24h": {
        "name": "Nudge — no referral yet",
        "subject": "One share. {{ jump }} spots.",
        "body": """Hey {{ first_name }},

You're #{{ position }} of {{ queue_size }}. Quietly waiting is fine — but one share is not.

Your link: {{ referral_link }}

The next person who joins through it moves you above everyone with fewer invites. That's the whole trick.""",
    },
    "near_milestone": {
        "name": "One invite from a milestone",
        "subject": "You're one invite from {{ milestone_title }}",
        "body": """{{ first_name }}, you are one invite away.

{{ milestone_title }} unlocks at {{ milestone_threshold }} referrals. You have {{ referral_count }}.

One share: {{ referral_link }}

{{ milestone_reward }}""",
    },
    "launch": {
        "name": "Launch countdown",
        "subject": "{{ days }} days until {{ project_name }} opens",
        "body": """{{ first_name }},

{{ project_name }} opens in {{ days }} days, and you're #{{ position }} in line.

Want a better seat? {{ referral_link }}

We'll send your access the moment the doors open.""",
    },
    "stalled_invite": {
        "name": "Invite not claimed",
        "subject": "Your seat in {{ cohort_name }} is still warm",
        "body": """{{ first_name }},

Your {{ cohort_name }} seat is still reserved, but it expires soon.

Claim it here: {{ invite_url }}

If you're no longer interested, you can unsubscribe below — no hard feelings.""",
    },
}


TRIGGER_LABELS = {
    "no_referral": "No referral after N hours",
    "near_milestone": "One referral from a milestone",
    "wave_open": "Invite wave is open",
    "launch_countdown": "Launch is within N hours",
    "stalled_invite": "Invite not claimed after N hours",
}


DEFAULT_RULES = [
    ("no_referral", "nudge_24h", 24, True),
    ("near_milestone", "near_milestone", 0, True),
    ("stalled_invite", "stalled_invite", 72, True),
    ("launch_countdown", "launch", 72, True),
]


def _shell(project: Project, body_html: str, unsubscribe_url: str) -> str:
    accent = project.accent or "#C6FF4F"
    return f"""<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4f1ea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#111112;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea;padding:28px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e3ded2;border-radius:18px;overflow:hidden;">
          <tr><td style="height:6px;background:{accent};"></td></tr>
          <tr><td style="padding:28px 32px 8px 32px;">
            <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#8a8578;">{project.name}</div>
          </td></tr>
          <tr><td style="padding:8px 32px 28px 32px;font-size:16px;line-height:1.65;color:#1b1b1d;">
            {body_html}
          </td></tr>
          <tr><td style="padding:0 32px 28px 32px;">
            <div style="border-top:1px solid #ece7db;padding-top:16px;font-size:12px;line-height:1.6;color:#8a8578;">
              You're receiving this because you joined the {project.name} waitlist.<br/>
              <a href="{unsubscribe_url}" style="color:#8a8578;">Unsubscribe</a>
            </div>
          </td></tr>
        </table>
        <div style="max-width:560px;padding:16px 8px;font-size:11px;color:#a9a396;letter-spacing:0.06em;">
          sent by waitloop · a waitlist that grows itself
        </div>
      </td></tr>
    </table>
  </body>
</html>"""


def render(template_str: str, context: dict[str, Any]) -> str:
    return Template(template_str).render(**context)


def body_to_html(body: str) -> str:
    paragraphs = [p.strip() for p in body.split("\n\n") if p.strip()]
    html = []
    for p in paragraphs:
        safe = (
            p.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\n", "<br/>")
        )
        # Linkify bare urls.
        parts = []
        for token in safe.split(" "):
            if token.startswith("http://") or token.startswith("https://"):
                clean = token.rstrip(".,)")
                suffix = token[len(clean) :]
                parts.append(
                    f'<a href="{clean}" style="color:#111112;font-weight:600;text-decoration:underline;">{clean}</a>{suffix}'
                )
            else:
                parts.append(token)
        html.append(f'<p style="margin:0 0 16px 0;">{" ".join(parts)}</p>')
    return "".join(html)


async def get_template(db: AsyncSession, project_id: str, key: str) -> EmailTemplate | None:
    return (
        await db.execute(
            select(EmailTemplate).where(
                EmailTemplate.project_id == project_id, EmailTemplate.key == key
            )
        )
    ).scalar_one_or_none()


def base_context(project: Project, sub: Subscriber) -> dict[str, Any]:
    from app.services.queue import referral_link

    return {
        "first_name": first_name(sub.name, sub.email),
        "name": sub.name or first_name(sub.name, sub.email),
        "email": sub.email,
        "project_name": project.name,
        "project_tagline": project.tagline,
        "referral_link": referral_link(sub.ref_code),
        "referral_count": sub.referral_count,
        "ref_code": sub.ref_code,
        "unsubscribe_url": f"{settings.public_base_url.rstrip('/')}/unsubscribe/{sub.ref_code}",
        "confirm_url": f"{settings.public_base_url.rstrip('/')}/confirm/{sub.confirm_token}",
        "position": "—",
        "queue_size": "—",
        "jump": project.referral_jump,
        "launch_date": project.launch_at.strftime("%B %d") if project.launch_at else "",
        "days": "—",
        "cohort_name": "",
        "wave": 1,
        "seat": 0,
        "seats": 0,
        "invite_url": "",
        "milestone_title": "",
        "milestone_threshold": 0,
        "milestone_description": "",
        "milestone_reward": "",
        "friend_name": "A friend",
    }


async def deliver(to_email: str, subject: str, html: str, text: str) -> tuple[str, str, str]:
    """Return (status, provider, provider_id_or_error)."""
    provider = settings.email_provider.lower()

    if provider == "smtp" and settings.smtp_host:
        try:
            from email.message import EmailMessage

            import aiosmtplib

            msg = EmailMessage()
            msg["From"] = settings.email_from
            msg["To"] = to_email
            msg["Subject"] = subject
            if settings.email_reply_to:
                msg["Reply-To"] = settings.email_reply_to
            msg.set_content(text)
            msg.add_alternative(html, subtype="html")
            await aiosmtplib.send(
                msg,
                hostname=settings.smtp_host,
                port=settings.smtp_port,
                username=settings.smtp_username or None,
                password=settings.smtp_password or None,
                start_tls=settings.smtp_starttls,
                timeout=20,
            )
            return "sent", "smtp", ""
        except Exception as exc:  # pragma: no cover - depends on external service
            logger.warning("SMTP delivery failed: %s", exc)
            return "failed", "smtp", str(exc)[:300]

    if provider == "resend" and settings.resend_api_key:
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                r = await client.post(
                    f"{settings.resend_base_url.rstrip('/')}/emails",
                    headers={"Authorization": f"Bearer {settings.resend_api_key}"},
                    json={
                        "from": settings.email_from,
                        "to": [to_email],
                        "subject": subject,
                        "html": html,
                        "text": text,
                    },
                )
            if r.status_code >= 300:
                return "failed", "resend", r.text[:300]
            return "sent", "resend", r.json().get("id", "")
        except Exception as exc:  # pragma: no cover
            return "failed", "resend", str(exc)[:300]

    if provider == "cloudflare" and settings.cloudflare_api_token and settings.cloudflare_account_id:
        try:
            async with httpx.AsyncClient(timeout=25) as client:
                r = await client.post(
                    f"{settings.cloudflare_api_base.rstrip('/')}/accounts/"
                    f"{settings.cloudflare_account_id}/email/sending/send",
                    headers={"Authorization": f"Bearer {settings.cloudflare_api_token}"},
                    json={
                        "to": to_email,
                        "from": settings.email_from,
                        "subject": subject,
                        "html": html,
                        "text": text,
                    },
                )
            payload = r.json() if r.content else {}
            if r.status_code >= 300 or not payload.get("success", False):
                errors = payload.get("errors") or []
                detail = "; ".join(
                    str(e.get("message", e)) if isinstance(e, dict) else str(e) for e in errors
                )
                return "failed", "cloudflare", (detail or r.text)[:300]
            result = payload.get("result") or {}
            return "sent", "cloudflare", result.get("message_id", "")
        except Exception as exc:  # pragma: no cover
            return "failed", "cloudflare", str(exc)[:300]

    # Console provider: fully functional product, email captured in the outbox.
    logger.info("[email:console] to=%s subject=%s", to_email, subject)
    return "logged", "console", ""


async def send_email(
    db: AsyncSession,
    *,
    project: Project,
    subscriber: Subscriber,
    template_key: str,
    context: dict[str, Any] | None = None,
    transactional: bool = False,
    force: bool = False,
) -> EmailLog | None:
    template = await get_template(db, project.id, template_key)
    if not template:
        logger.warning("Missing template %s for project %s", template_key, project.id)
        return None
    if not template.enabled and not transactional:
        return None

    now = utcnow()
    if not transactional and not force and subscriber.last_email_at:
        last = subscriber.last_email_at
        if last.tzinfo is None:
            last = last.replace(tzinfo=UTC)
        if (now - last).total_seconds() < settings.email_suppression_hours * 3600:
            return None

    ctx = base_context(project, subscriber)
    if context:
        ctx.update(context)

    subject = render(template.subject, ctx)
    text = render(template.body, ctx)
    html = _shell(project, body_to_html(text), ctx["unsubscribe_url"])

    status, provider, detail = await deliver(subscriber.email, subject, html, text)

    log = EmailLog(
        project_id=project.id,
        subscriber_id=subscriber.id,
        template_key=template_key,
        subject=subject,
        to_email=subscriber.email,
        status=status,
        provider=provider,
        provider_id=detail if status != "failed" else "",
        error=detail if status == "failed" else "",
    )
    db.add(log)

    if status in ("sent", "logged"):
        subscriber.last_email_at = now
        day = now.strftime("%Y-%m-%d")
        if subscriber.email_day != day:
            subscriber.email_day = day
            subscriber.emails_sent_today = 1
        else:
            subscriber.emails_sent_today = (subscriber.emails_sent_today or 0) + 1

    return log


async def send_raw(
    db: AsyncSession,
    *,
    project: Project,
    to_email: str,
    subject: str,
    body: str,
    template_key: str = "test",
) -> EmailLog:
    html = _shell(
        project,
        body_to_html(body),
        f"{settings.public_base_url.rstrip('/')}/unsubscribe/preview",
    )
    status, provider, detail = await deliver(to_email, subject, html, body)
    log = EmailLog(
        project_id=project.id,
        template_key=template_key,
        subject=subject,
        to_email=to_email,
        status=status,
        provider=provider,
        provider_id=detail if status != "failed" else "",
        error=detail if status == "failed" else "",
    )
    db.add(log)
    return log


async def ensure_templates(db: AsyncSession, project_id: str) -> None:
    existing = set(
        (await db.execute(select(EmailTemplate.key).where(EmailTemplate.project_id == project_id)))
        .scalars()
        .all()
    )
    for key, data in DEFAULT_TEMPLATES.items():
        if key in existing:
            continue
        db.add(
            EmailTemplate(
                project_id=project_id,
                key=key,
                name=data["name"],
                subject=data["subject"],
                body=data["body"],
            )
        )

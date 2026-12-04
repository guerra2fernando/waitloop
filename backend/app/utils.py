import secrets
import string
from datetime import UTC, datetime

ALPHABET = string.ascii_uppercase + string.digits
REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def utcnow() -> datetime:
    return datetime.now(UTC)


def new_token(n: int = 32) -> str:
    return secrets.token_urlsafe(n)[:64]


def new_ref_code(length: int = 7) -> str:
    return "".join(secrets.choice(REF_ALPHABET) for _ in range(length))


def as_aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt


def clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


DISPOSABLE_DOMAINS = {
    "mailinator.com",
    "guerrillamail.com",
    "10minutemail.com",
    "tempmail.com",
    "temp-mail.org",
    "yopmail.com",
    "throwawaymail.com",
    "sharklasers.com",
    "getnada.com",
    "dispostable.com",
    "trashmail.com",
    "maildrop.cc",
    "fakeinbox.com",
    "spam4.me",
}


def is_disposable(email: str) -> bool:
    domain = email.rsplit("@", 1)[-1].lower()
    return domain in DISPOSABLE_DOMAINS


def normalize_email(email: str) -> str:
    return email.strip().lower()


def mask_email(email: str) -> str:
    local, _, domain = email.partition("@")
    if not domain:
        return "***"
    visible = local[:2] if len(local) > 2 else local[:1]
    return f"{visible}{'*' * max(1, len(local) - len(visible))}@{domain}"


def first_name(name: str, email: str) -> str:
    if name.strip():
        return name.strip().split()[0]
    local = email.split("@")[0]
    cleaned = "".join(ch for ch in local if ch.isalpha())
    return cleaned.capitalize()[:18] if cleaned else "there"


def humanize_delta(dt: datetime | None) -> str:
    if not dt:
        return "—"
    dt = as_aware(dt)
    seconds = int((utcnow() - dt).total_seconds())
    if seconds < 60:
        return "just now"
    if seconds < 3600:
        return f"{seconds // 60}m ago"
    if seconds < 86400:
        return f"{seconds // 3600}h ago"
    return f"{seconds // 86400}d ago"

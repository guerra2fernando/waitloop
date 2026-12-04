from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Waitloop"
    env: str = "development"
    debug: bool = False

    # Core
    secret_key: str = "dev-only-secret-change-me-please-0123456789abcdef"
    database_url: str = "sqlite+aiosqlite:///./waitloop.db"
    public_base_url: str = "http://localhost:3000"
    cookie_name: str = "waitloop_session"
    cookie_secure: bool = False
    access_token_days: int = 14
    cors_origins: str = "http://localhost:3000"

    # Edge / proxy
    edge_secret: str = ""
    trust_proxy: bool = True

    # Email
    email_provider: str = "console"  # console | smtp | resend
    email_from: str = "Waitloop <hello@waitloop.lengrowth.com>"
    email_reply_to: str = ""
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_starttls: bool = True
    resend_api_key: str = ""
    resend_base_url: str = "https://api.resend.com"
    cloudflare_account_id: str = ""
    cloudflare_api_token: str = ""
    cloudflare_api_base: str = "https://api.cloudflare.com/client/v4"
    email_suppression_hours: int = 20
    email_daily_cap: int = 2

    # Background engine
    nudge_interval_seconds: int = 180
    nudge_enabled: bool = True

    # Demo / bootstrap
    seed_demo: bool = True
    admin_emails: str = ""

    @property
    def is_production(self) -> bool:
        return self.env == "production"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def admin_email_list(self) -> list[str]:
        return [e.strip().lower() for e in self.admin_emails.split(",") if e.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

# waitloop

**A waitlist that grows itself.**

Waitloop turns a static early-access queue into a compounding acquisition channel. Referral
queue jumps, cohort invite waves, milestone drops and lifecycle nudges keep demand warm until
launch — and the analytics show exactly which invites compound, which cohorts stall, and where
the queue goes quiet.

Live at **[waitloop.lengrowth.com](https://waitloop.lengrowth.com)**.

![Waitloop marketing page](docs/hero.png)

| Public waitlist | Operator dashboard |
| --- | --- |
| ![Waitlist page](docs/waitlist.png) | ![Dashboard](docs/dashboard.png) |

---

## The four loops

| Loop | What it does |
| --- | --- |
| **Referral queue jumps** | Every confirmed invite lifts the referrer above everyone with fewer referrals. Position is public and recalculated live. |
| **Cohort invite waves** | Fixed-seat waves filled by referral rank, with unique invite links, claim tracking, and unclaimed seats released back into the queue. |
| **Milestone drops** | Threshold rewards (badges, lifetime pricing, founder access) unlock automatically on confirmed referrals and send a drop email. |
| **Lifecycle nudges** | A quiet rules engine: no referral after 24h, one invite from a milestone, an unclaimed seat, launch approaching. Suppression window and daily cap built in. |

Everything is measured end to end: **waitlist → confirmed → invited → activated → converted →
revenue**, with K-factor, viral cycle time, cohort claim rates and stall detection.

---

## Architecture

```
                    ┌──────────────────────────────┐
   waitloop.        │  Cloudflare Worker (edge)    │  TLS, security headers,
   lengrowth.com ──▶│  waitloop-edge               │  shared-secret origin gate
                    └──────────────┬───────────────┘
                                   │ http://origin:8080
                    ┌──────────────▼───────────────┐
                    │  Caddy (origin gate)         │  rejects anything without
                    │  :8080                       │  X-Waitloop-Edge
                    └───────┬──────────────┬───────┘
                            │              │
                 ┌──────────▼───┐   ┌──────▼────────┐
                 │ Next.js 16   │   │ FastAPI       │
                 │ standalone   │   │ uvicorn       │
                 └──────────────┘   └──────┬────────┘
                                           │
                                    ┌──────▼────────┐
                                    │ PostgreSQL 17 │
                                    └───────────────┘
```

- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2 async, PostgreSQL (SQLite for local dev),
  JWT httpOnly cookies, Argon2, Jinja2 email templates.
- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn/ui, custom SVG charts.
- **Infra:** AWS EC2 `t4g.micro` (Ubuntu 24.04 ARM) running Docker Compose; Cloudflare Worker
  with a custom domain for TLS and the public hostname.

The Worker holds the public hostname and forwards to the origin with a secret header. Caddy
refuses every request that does not carry it, so the origin IP cannot be used directly.

---

## Repository layout

```
waitloop/
├── backend/
│   ├── app/
│   │   ├── routers/          auth, projects, public, cohorts, milestones, emails, analytics
│   │   ├── services/         queue math, email delivery, nudge engine, analytics, demo seed
│   │   ├── models.py         users, projects, subscribers, cohorts, milestones, emails, events
│   │   └── main.py           app factory, lifespan, background nudge sweep
│   └── tests/test_api.py     end-to-end API tests (join → confirm → referral → cohort claim)
├── frontend/
│   ├── app/                  marketing, public waitlist, invite/confirm, dashboard
│   ├── components/           brand, charts, waitlist experience, dashboard views
│   └── lib/                  typed API client, waitlist hook, formatters
├── edge/                     Cloudflare Worker + wrangler config
├── deploy/                   bootstrap, release, edge scripts
├── Caddyfile
└── docker-compose.yml
```

---

## Local development

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

The default configuration uses SQLite (`backend/waitloop.db`) and seeds a complete demo
workspace on first boot. API docs: <http://localhost:8000/docs>.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

`frontend/.env.local`:

```env
WAITLOOP_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Next.js rewrites `/api/*`, `/r/*` and `/health` to the backend, so the browser only ever talks
to one origin and the httpOnly session cookie works without CORS.

### Demo account

```
email:    demo@waitloop.dev
password: waitloop
```

The seed creates two projects (`waitloop` and `orbit-notes`), ~380 subscribers with a realistic
referral graph, two invite waves, four milestone drops and an email outbox.

### Tests

```bash
cd backend
pytest -q
```

The suite covers health, public page data, double opt-in join, referral credit on confirmation,
operator auth, analytics, subscriber listing, and the full cohort fill → send → open → claim
flow.

---

## Deploy

### 1. Origin (EC2)

```bash
# Ubuntu 24.04 ARM, t4g.micro, 20 GB gp3
# security group: 22 from your IP, 8080 from 0.0.0.0/0
scp deploy/bootstrap.sh ubuntu@<ip>:/tmp/
ssh ubuntu@<ip> 'sudo bash /tmp/bootstrap.sh'

ssh ubuntu@<ip>
sudo git clone https://github.com/guerra2fernando/waitloop.git /opt/waitloop
cd /opt/waitloop
sudo cp .env.production.example .env
# fill SECRET_KEY, POSTGRES_PASSWORD, EDGE_SECRET
sudo docker compose up -d --build
```

The stack starts Postgres, the API, the Next.js server and Caddy. Only Caddy is published, on
`:8080`.

### 2. Edge (Cloudflare)

```bash
ORIGIN_IP=<elastic-ip> EDGE_SECRET=<same-secret> ./deploy/edge.sh
```

This deploys `waitloop-edge` and attaches the `waitloop.lengrowth.com` custom domain. Cloudflare
provisions the DNS record and the TLS certificate automatically.

### 3. Updates

```bash
ssh ubuntu@<ip> 'sudo bash /opt/waitloop/deploy/release.sh'
```

---

## Email

`EMAIL_PROVIDER` controls delivery:

| Provider | Behaviour |
| --- | --- |
| `console` (default) | Renders the full HTML and stores it in the outbox. Nothing leaves the server. Joins auto-confirm in this mode so the product stays fully explorable without an email provider. |
| `smtp` | Sends through any SMTP relay (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`). |
| `resend` | Sends through Resend (`RESEND_API_KEY`). |
| `cloudflare` | Sends through Cloudflare Email Service (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`). Requires the sender domain to be onboarded for Email Sending. |

Templates are editable per project and support `{{ first_name }}`, `{{ position }}`,
`{{ referral_link }}`, `{{ milestone_title }}`, `{{ invite_url }}` and friends. The outbox records
every send with its template, provider and status.

The lifecycle engine runs inside the API process every three minutes. It only sends when a rule
matches, the subscriber is eligible, and the suppression window (20h) and daily cap (2) allow it.

---

## Core API

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/public/projects/{slug}/join` | Join with optional `ref`, double opt-in |
| `GET` | `/api/public/projects/{slug}/status/{code}` | Live position, milestones, referrals |
| `POST` | `/api/public/confirm/{token}` | Confirm email, credit the referrer |
| `GET` | `/r/{code}` | Referral redirect + click event |
| `POST` | `/api/public/invite/{token}/claim` | Claim a cohort seat |
| `POST` | `/api/auth/login` | Operator session (httpOnly cookie) |
| `GET` | `/api/projects` | Workspace overview |
| `GET` | `/api/projects/{slug}/analytics` | Funnel, K-factor, cohorts, stalls |
| `POST` | `/api/projects/{slug}/cohorts/{id}/fill` | Fill by referral rank |
| `POST` | `/api/projects/{slug}/cohorts/{id}/send` | Send unique invite links |
| `POST` | `/api/projects/{slug}/emails/run` | Run the lifecycle engine now |

Full interactive docs at `/docs` on the API origin.

---

## Security notes

- Operator sessions are httpOnly, SameSite=Lax cookies; passwords are Argon2 hashed.
- Public joins are rate-limited per IP, honeypotted, and reject disposable domains.
- Referral credit requires a confirmed email (double opt-in on by default).
- The origin only accepts traffic carrying the Worker's shared secret.
- Cohort invite tokens are single-purpose, unguessable, and revocable.
- The lifecycle engine enforces a per-subscriber suppression window and daily cap.

---

## Roadmap

- Cloudflare Email Sending / SES delivery adapter with domain verification.
- Per-project custom domains and embeddable `<script>` widget.
- Webhooks and Zapier/Slack events for joins, claims and conversions.
- A/B testing for public-page headlines and milestone ladders.
- CSV import for existing waitlists with position backfill.

---

Built by [guerra2fernando](https://github.com/guerra2fernando). The product runs on its own
waitlist: [waitloop.lengrowth.com](https://waitloop.lengrowth.com).

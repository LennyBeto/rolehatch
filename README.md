# PerchRole

A free-for-job-seekers job search platform: listings aggregated directly from company career pages (Greenhouse, Lever, Workday, BambooHR, Ashby, SmartRecruiters, Workable, Recruitee), with fast filterable search, an applicant dashboard (profile, CV and cover letter builders, ATS scan), the Perchie AI assistant, and analytics and promotion tools for employers. Payments run through Paystack.

![License: MIT](https://img.shields.io/badge/license-MIT-2F4F3F)

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database & Migrations](#database--migrations)
- [Running Locally](#running-locally)
- [Job Scraping Pipeline](#job-scraping-pipeline)
- [Caching Strategy](#caching-strategy)
- [Authentication](#authentication)
- [Applicant Dashboard](#applicant-dashboard)
- [Perchie Chatbot](#perchie-chatbot)
- [Payments & Monetization](#payments--monetization)
- [Employer Analytics](#employer-analytics)
- [Paywall Rules](#paywall-rules)
- [Community: PerchRole Tech Hub](#community-perchrole-tech-hub)
- [Performance & Scalability](#performance--scalability)
- [Deployment](#deployment)
- [Security](#security)
- [Project Workflow](#project-workflow)
- [Roadmap](#roadmap)
- [License](#license)

---

## Overview

PerchRole solves the two-sided problem every job board has: job seekers want fresh, real listings without noise, and employers want visibility without paying agency fees. PerchRole pulls postings directly from the ATS platforms companies already use, with no manual re-posting. Browsing and searching stay free; revenue comes from promoted listings paid for by employers, plus usage-based paywalls on premium applicant tools (see [Paywall Rules](#paywall-rules)).

**Core features:**
- Multi-source job aggregation (Greenhouse, Lever, Workday, BambooHR, Ashby, SmartRecruiters, Workable, Recruitee)
- Fast, cached, filterable search (location, salary, remote type, keyword, quick-filter chips)
- Magic-link authentication (no passwords to manage or leak)
- Save / Mark Applied / Hide tracking, with hidden jobs auto-deleted after 5 days
- Applicant dashboard: profile with avatar, CV upload and parsed summary, ATS-friendly CV templates, ATS-ready cover letter builder, ATS scan
- Perchie, the in-site AI assistant (Google AI Studio / Gemini)
- Employer dashboard with domain-verified ownership, listing analytics, and plan-based promotion and refresh credits; personal free-mail addresses are blocked from posting and promoting
- Paystack-powered promoted listings (KES 6,500 for 14 days) and a wallet with multiple payment options
- Usage-based paywalls (CV builder, ATS scan, job views, CV templates)
- PerchRole Tech Hub Discord community with a jobs feed
- Hourly automated re-sync with stale-listing cleanup

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router) + React, TypeScript |
| UI | TailwindCSS + Chakra UI |
| Backend | Python 3.12, FastAPI |
| Database | PostgreSQL (via Supabase), SQLAlchemy ORM, Alembic migrations |
| Auth | Supabase Auth (magic link / OTP) |
| Cache | Upstash Redis (serverless, REST-based) |
| Payments | Paystack (checkout + webhooks); wallet via M-Pesa, Paystack, Bachs |
| AI | Google AI Studio (Gemini), powering Perchie |
| Hosting | Vercel (frontend), Google Cloud Run (backend) |
| DNS / CDN | Cloudflare |
| CI/CD | Google Cloud Build |
| Infra as Code | Terraform |
| Scheduling | Google Cloud Scheduler |
| Containerization | Docker |

---

## Architecture

```
                    ┌─────────────┐
                    │   Vercel    │
                    │  (Next.js)  │
                    └──────┬──────┘
                           │ HTTPS
                           ▼
                    ┌─────────────┐        ┌──────────────┐
                    │  Cloud Run  │◄──────►│ Upstash Redis│
                    │  (FastAPI)  │        │   (cache)    │
                    └──────┬──────┘        └──────────────┘
                           │
        ┌─────────────┬────┴────────┬──────────────┐
        ▼             ▼             ▼              ▼
 ┌───────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐
 │  Supabase │ │  Paystack  │ │  Google AI │ │   Cloud    │
 │ (Postgres │ │ (Checkout  │ │   Studio   │ │  Scheduler │
 │  + Auth)  │ │ + Webhook) │ │  (Gemini)  │ │  (hourly)  │
 └───────────┘ └────────────┘ └────────────┘ └─────┬──────┘
                                                    │ triggers
                                                    ▼
                                        ┌────────────────────────┐
                                        │ /internal/sync-jobs    │
                                        │ → Greenhouse/Lever/    │
                                        │   Workday/BambooHR APIs│
                                        └────────────────────────┘
```

**Request flow (search):** Frontend → FastAPI `/api/jobs/search` → check Upstash Redis cache → on miss, query Postgres (featured listings sorted first) → cache result → return.

**Scraping flow:** Cloud Scheduler (hourly, secret-header authenticated) → `/internal/sync-jobs` → iterates active companies → per-source scraper adapter → idempotent upsert into `jobs` (dedup via `(source, external_id)` unique index + Redis pre-check) → deactivates stale postings not seen in the current run.

---

## Repository Structure

```
rolehatch/
├── LICENSE
├── README.md
├── EVIDENCE.md              # Chronological proof-of-build log
├── BUILDLOG.md              # Phase-by-phase progress tracker
├── docker-compose.yml       # Local dev orchestration
├── .gcloudignore            # Keeps secrets/state out of Cloud Build uploads
├── frontend/                # Next.js app
│   ├── app/                 # Routes: /, /auth/callback, /dashboard, /post-job,
│   │                        #   /promote/[jobId], /applicant/dashboard,
│   │                        #   /applicant/cv-templates, cover letter templates,
│   │                        #   wallet, /blog, /pricing, /company, /contact, legal pages
│   ├── components/          # SearchBar, FilterSidebar, JobList, SignInModal,
│   │                        #   CVBuilderCard, CVTemplatePicker, ChatWidget (Perchie), etc.
│   ├── lib/                 # Supabase client, AuthContext, API helpers
│   ├── theme/               # Chakra theme (brand colors)
│   └── public/logo.svg
├── backend/                 # FastAPI app
│   ├── app/
│   │   ├── core/            # config, security (JWT), cache (Redis), limiter (rate limits)
│   │   ├── db/              # SQLAlchemy session/base
│   │   ├── models/          # Company, Job, SavedJob, JobAlert, ContactMessage
│   │   ├── schemas/         # Pydantic request/response models
│   │   ├── api/routes/      # jobs, saved_jobs, promote, employer_jobs, job_alerts,
│   │   │                    #   companies, contact, internal, chat, wallet
│   │   └── services/
│   │       ├── pipeline.py  # Scraper → Postgres upsert pipeline
│   │       ├── scrapers/    # greenhouse, lever, workday, bamboohr
│   │       └── chatbot      # Perchie service (Gemini)
│   ├── alembic/             # DB migrations
│   ├── .dockerignore
│   └── Dockerfile
└── infra/
    ├── cloudbuild.yaml      # CI/CD pipeline
    └── main.tf              # Terraform: Artifact Registry, secrets, schedulers, IAM
```

---

## Getting Started

### Prerequisites
- Node.js 20.9+
- Python 3.12+
- A [Supabase](https://supabase.com) project
- An [Upstash](https://upstash.com) Redis database
- A [Paystack](https://paystack.com) account (test mode is fine to start)
- A [Google AI Studio](https://aistudio.google.com) API key (for Perchie)
- Google Cloud SDK (`gcloud`) for deployment

### Clone and install

```bash
git clone https://github.com/LennyBeto/rolehatch.git
cd rolehatch

# Frontend
cd frontend
npm install
cd ..

# Backend
cd backend
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cd ..
```

---

## Environment Variables

The full list, including M-Pesa, Bachs and Discord, lives in `backend/.env.example`. Core values:

### `backend/.env`

```dotenv
# ── Database ──────────────────────────────────────────────
# Copy the Transaction pooler connection string from Supabase Dashboard → Connect.
DATABASE_URL=postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres

# ── Supabase (Project Settings → API) ────────────────────
SUPABASE_URL=https://[project-ref].supabase.co
SUPABASE_JWT_SECRET=your-jwt-secret-here          # Settings → JWT Keys → Legacy JWT Secret
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # secret! server-side only

# ── Cache ─────────────────────────────────────────────────
UPSTASH_REDIS_URL=https://your-instance.upstash.io
UPSTASH_REDIS_TOKEN=your-upstash-token

# ── Internal / scheduler ─────────────────────────────────
SCHEDULER_SECRET=generate-with-openssl-rand-hex-32

# ── Paystack ──────────────────────────────────────────────
PAYSTACK_SECRET_KEY=sk_test_...      # also used to verify webhook signatures (x-paystack-signature)
PAYSTACK_PUBLIC_KEY=pk_test_...
FRONTEND_URL=http://localhost:3000

# ── AI (Perchie) ──────────────────────────────────────────
GEMINI_API_KEY=your-google-ai-studio-key

# ── CORS ──────────────────────────────────────────────────
ALLOWED_ORIGINS=http://localhost:3000

# ── DB pool / workers (tune for load) ─────────────────────
# Local defaults. Production runs 3 / 2 / 2 (see Deployment).
DB_POOL_SIZE=10
DB_MAX_OVERFLOW=20
DB_POOL_TIMEOUT=30
WEB_CONCURRENCY=2
```

### `frontend/.env.local`

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8081
NEXT_PUBLIC_SUPABASE_URL=https://[project-ref].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

> **Never** prefix `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY` or `GEMINI_API_KEY` with `NEXT_PUBLIC_`; that inlines them into client-side JS. Only the anon/publishable Supabase key belongs in the frontend.

---

## Database & Migrations

Schema lives in `backend/app/models/`: `Company`, `Job`, `SavedJob`, `JobAlert`, `JobDailyStat`, `ContactMessage`, plus the tables backing employer subscriptions, paywall quotas and credits.

```bash
cd backend
alembic upgrade head
```

Applicant CV files are stored in the private Supabase Storage bucket `cvs`; configure the backend service-role key and create that bucket before accepting uploads. Older CVs stored in the database remain readable and are moved to object storage when their owner uploads a replacement.

Enable required Postgres extensions once (via Supabase SQL editor or a migration):

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

Row-Level Security policies (run in Supabase SQL editor) restrict `saved_jobs` to their owning user and lock `jobs` writes to the service role. See `EVIDENCE.md` for the exact statements applied.

---

## Running Locally

```bash
# Terminal 1: backend
cd backend
uvicorn app.main:app --reload --port 8081

# Terminal 2: frontend
cd frontend
npm run dev
```

Visit `http://localhost:3000`.

Or with Docker Compose:

```bash
docker compose up --build
```

---

## Job Scraping Pipeline

Adapters live in `backend/app/services/scrapers/`, one per source:

| Source | Method | Notes |
|---|---|---|
| Greenhouse | Public JSON API | `boards-api.greenhouse.io`; stable, documented |
| Lever | Public JSON API | `api.lever.co/v0/postings`; stable, documented |
| Workday | Internal CXS endpoint | Undocumented, self-throttled, per-tenant |
| BambooHR | Public careers feed | Undocumented, verify ToS per tenant |
| Ashby | Public jobs API | Board-token based |
| SmartRecruiters | Public jobs API | Company identifier based |
| Workable | Public jobs API | Account/subdomain based |
| Recruitee | Public careers API | Company identifier based |

`pipeline.py` orchestrates: fetch → Redis dedup pre-check → idempotent Postgres upsert (`ON CONFLICT (source, external_id) DO UPDATE`) → deactivate postings not seen in the current run. It also infers level, remote type and tech stack from each posting. Triggered hourly via Cloud Scheduler → `POST /internal/sync-jobs` (shared-secret header, not a user JWT).

**Before adding a new source:** check its `robots.txt` and Terms of Service. Workday/BambooHR endpoints are undocumented and can change without notice; failures are isolated per company so one broken tenant doesn't halt the whole sync run.

---

## Caching Strategy

Upstash Redis, applied in priority order for capacity savings:

1. **Search/filter results**: ~55 min TTL (just under the hourly scrape cycle)
2. **Individual job listings**: 1 hr TTL
3. **Facet/aggregation counts and platform stats**: 30 min TTL
4. **Scraper dedup**: 24 hr TTL per posting, avoids redundant DB writes on unchanged listings

---

## Authentication

Supabase magic-link (OTP) auth; no passwords stored or managed by PerchRole. Flow:

1. User enters email → `supabase.auth.signInWithOtp()`
2. Clicks emailed link → redirected to `/auth/callback`
3. Session established client-side; subsequent API calls attach the Supabase JWT as a `Bearer` token
4. Backend verifies the JWT against `SUPABASE_JWT_SECRET` in `core/security.py`

Protected actions are scoped server-side to `user["sub"]` **and** backed by Supabase Row-Level Security: two independent enforcement layers. Auth is stateless, so any number of users can be signed in concurrently.

---

## Applicant Dashboard

`/applicant/dashboard` is the job seeker's home:

- **Profile:** avatar (upload or avatar picker), full name, expertise, and CV upload. The CV is parsed into a "Full Name - Expertise" headline and a 30-50 word professional summary (or typed manually). Saving collapses the section to avatar, name and expertise; "Reset profile details" restores the default state. Profile details and the CV can be edited or deleted.
- **Job tracking:** Saved / Applied / Hidden jobs. Jobs hidden for more than 5 days are deleted automatically.
- **CV Builder:** "Build my CV" opens `/applicant/cv-templates`, where the applicant picks from five ATS-friendly templates (Classic, Modern, Compact, Technical, Executive) previewed with a sample CV, then reviews and completes Work Experience, Education and Skills. The applicant's CV (PDF or Google Docs) is parsed and rendered into the chosen template, with CV readiness above 95% once all sections are completed.
- **Cover Letter Builder:** "Build my Cover Letter" opens a Cover Letter Templates page with five ATS-friendly single-column templates, following the same flow as the CV builder.
- **ATS scan:** scores a CV against ATS criteria (quota rules in [Paywall Rules](#paywall-rules)).

---

## Perchie Chatbot

Perchie is the site-wide assistant, mounted as a chat widget. It answers questions about PerchRole, interviews, CVs and general requests. The frontend `ChatWidget` calls the `/api/chat` route, which uses a backend chatbot service backed by **Google AI Studio (Gemini)**. The provider is isolated behind that service, so it can be swapped without touching the widget.

---

## Payments & Monetization

Card and mobile-money checkout for promoted listings and paywalled features runs through **Paystack**.

**Promoted listings:** employers pay KES 6,500 (approximately $49) to pin a listing to the top of search results for 14 days. Employers can also feature listings using credits included with an active employer plan.

- **Checkout:** `POST /api/promote/checkout/{job_id}` initializes a Paystack transaction and returns the authorization URL
- **Confirmation:** on return to the dashboard, the signed-in user can trigger `GET /api/promote/verify/{reference}`; the backend verifies the transaction directly with Paystack before activating the listing. The signature-verified Paystack webhook (HMAC-SHA512 of the raw body against `PAYSTACK_SECRET_KEY`, header `x-paystack-signature`) is also supported as a backup. A browser redirect alone never proves payment
- **Employer verification:** gated on the signed-in user's email domain matching the job's `Company.domain`. Free-mail domains (Gmail, Yahoo, Outlook, etc.) are blocked on both `/post-job` and promote, so personal accounts cannot post
- **Dashboard:** `/dashboard` shows an employer their own domain-matched listings and lets them promote directly

**Wallet payment options** (each shown as its own card on the wallet page):

| Provider | Status |
|---|---|
| M-Pesa | Live |
| Paystack | Live |
| Bachs (bachs.io) | Added as its own card |
| Payoneer | Planned |
| Wise | Planned |

Providers are added one at a time; each is isolated so existing options keep working.

**Employer plans:** Starter, Growth and Enterprise plans provide recurring monthly featured-listing credits and listing refreshes. Their configured analytics windows are 7, 14 and 30 days respectively; backend tier enforcement remains disabled until plans go live. Enterprise also includes a partner logo, company page and newsletter placement. Paystack plan codes must be configured before a plan can be purchased.

---

## Employer Analytics

The employer dashboard reports views and apply clicks for active listings owned by the signed-in user's verified company email domain. It shows daily totals and per-listing totals over selectable 7-, 14- or 30-day windows, plus a click rate.

- `POST /api/analytics/jobs/{job_id}/event` records a `view` or `apply_click`; daily counters are upserted per listing, and bot user agents are ignored
- `GET /api/analytics/employer/summary?days=14` returns the time series, totals and per-listing summary for the authenticated employer
- Event writes are rate-limited; reporting is scoped server-side to the employer's active, domain-matched listings

---

## Paywall Rules

Premium applicant tools are metered per user. Credits are consumed atomically in the database (no double-spend), a failed build refunds its credit, and payment grants are idempotent, keyed on the Paystack transaction reference.

| Feature | Free allowance | Paid |
|---|---|---|
| CV builder | 1 free build per user per month | $5 per further build |
| ATS scan | 1 free scan per user (lifetime), then locked | $3.99 buys 3 more scans, then locked again |
| CV template build | 1 free build (lifetime), then locked | $3.99 buys 3 more builds; packs stack |
| Job listings | 8 job views per month (counted on each "View Job" click) | $6/month membership for full access |
| Discord channel | Members only | One-time membership fee, no recurring subscription (price TBD) |

Paywalls are rolled out one feature at a time.

---

## Community: PerchRole Tech Hub

PerchRole Tech Hub is the project's Discord server, embedded on the site. Tech jobs from partner platforms (micro1, Mercor, Braintrust, Turing) are posted into the opportunities channel via webhook, divided by tech stack, with the PerchRole referral link attached per site. Review each platform's Terms of Service and referral program rules before enabling a feed.

---

## Performance & Scalability

- Redis caching on search, job detail, facets and stats keeps hot paths off Postgres
- Search selects only the columns it returns instead of hydrating full ORM objects
- Tunable SQLAlchemy pool (`DB_POOL_SIZE`, `DB_MAX_OVERFLOW`, `DB_POOL_TIMEOUT`) and Uvicorn workers (`WEB_CONCURRENCY`). Production runs `3 / 2 / 2`, so the worst case is 10 instances × 2 workers × 5 = 100 database connections
- Cloud Run autoscaling (`--max-instances`) for peak load; raise `--min-instances` above 0 to avoid cold starts
- GZip responses; indexed filters (`pg_trgm` title index, location, remote type, salary)
- Rate limiting via SlowAPI on public write endpoints, using one shared limiter (`app/core/limiter.py`) keyed on the real client IP: `CF-Connecting-IP` is trusted only when the connecting peer is a Cloudflare edge address, otherwise the last `X-Forwarded-For` entry is used. The default in-memory storage is per instance; point it at Redis for limits shared across Cloud Run instances

---

## Deployment

Production topology: **Cloudflare** (DNS/SSL, Full strict) → **Vercel** (`perchrole.com`) and **Cloud Run** (`api.perchrole.com`).

### Backend → Google Cloud Run

Deploys run through Cloud Build (`infra/cloudbuild.yaml`): build → push → migrate → deploy. Run it manually with:

```bash
gcloud builds submit --config infra/cloudbuild.yaml \
  --substitutions=_UPSTASH_URL=https://your-instance.upstash.io,_SUPABASE_URL=https://your-project-ref.supabase.co,_TAG=$(git rev-parse --short HEAD)
```

`_UPSTASH_URL` and `_SUPABASE_URL` have no defaults on purpose, so a build that forgets them fails instead of overwriting production config. The pipeline uses `--update-secrets` and `--update-env-vars`, so values configured outside the file (for example M-Pesa) are preserved.

Secrets (`DATABASE_URL`, `SUPABASE_JWT_SECRET`, `UPSTASH_REDIS_TOKEN`, `SCHEDULER_SECRET`, `PAYSTACK_SECRET_KEY`, `REVALIDATE_SECRET`, `GEMINI_API_KEY`) are pulled from Google Secret Manager at deploy time; never baked into the image or committed. `backend/.dockerignore` and `.gcloudignore` keep `.env` files and Terraform state out of the image and the build upload. Requires an active billing account linked to the GCP project (`gcloud billing projects link`), even though usage typically stays within Cloud Run's Always Free tier (2M requests/month).

Use the Supabase **session pooler** URL for `DATABASE_URL`: the direct `db.<ref>.supabase.co` host is IPv6-only and Cloud Run egress is IPv4.

Map the API domain, then switch `api` to **Proxied** in Cloudflare only after the Cloud Run certificate is active:

```bash
gcloud beta run domain-mappings create --service rolehatch-api --domain api.perchrole.com --region us-central1
```

Paystack webhook URL to register in the Paystack dashboard: `https://api.perchrole.com/api/promote/webhook`. Add a Cloudflare WAF skip rule for that path so webhook callbacks aren't challenged.

### Frontend → Vercel

```bash
cd frontend
vercel link
vercel env add NEXT_PUBLIC_API_URL production        # https://api.perchrole.com
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel --prod
```

In Supabase → Authentication → URL Configuration, set the Site URL to `https://perchrole.com` and add `https://perchrole.com/auth/callback` as a redirect URL.

### CI/CD

`infra/cloudbuild.yaml` automates build → push → migrate → deploy on every push to `main`. Create the trigger once, then add `_UPSTASH_URL` and `_SUPABASE_URL` as substitutions on it:

```bash
gcloud builds triggers create github \
  --repo-name="rolehatch" --repo-owner="LennyBeto" \
  --branch-pattern="^main$" --build-config="infra/cloudbuild.yaml"
```

### Infrastructure (Terraform)

`infra/main.tf` manages Artifact Registry, Secret Manager secret names, IAM and the Cloud Scheduler jobs (hourly sync, daily purge of hidden jobs). Never commit state or variable files.

```bash
cd infra
terraform apply -var project_id=YOUR_PROJECT_ID \
  -var api_base_url=https://api.perchrole.com \
  -var scheduler_secret="$(gcloud secrets versions access latest --secret=scheduler-secret)"
```

Full step-by-step walkthrough (Supabase → GCP secrets → Cloud Run → migrations → Vercel → domain mapping → post-deploy checklist) is documented in `BUILDLOG.md`.

---

## Security

- **No raw SQL**: all queries via SQLAlchemy ORM, preventing injection
- **Input validation**: every request/response shaped by Pydantic schemas
- **JWT verification**: Supabase tokens verified server-side on every protected route
- **Row-Level Security**: database-level enforcement independent of API logic
- **Secrets**: never committed; loaded via environment locally, Google Secret Manager in production; excluded from Docker images and Cloud Build uploads
- **CORS**: explicit origin allowlist, no wildcards
- **Security headers**: `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security` set on every response
- **Rate limiting**: per real client IP behind Cloudflare, with spoof-resistant header handling
- **Webhook signature verification**: Paystack events verified (HMAC-SHA512) before any state change; client redirects are never trusted as proof of payment
- **Idempotent payments**: grants keyed on the transaction reference; credit spends are atomic and refunded on failure
- **Employer verification**: promoted-listing access gated on verified work-email domain ownership, with free-mail domains blocked
- **Scraping etiquette**: custom identifying User-Agent, self-throttled requests, per-tenant failure isolation, ToS/robots.txt review before adding a source

---

## Project Workflow

This repo follows a documented build process:
- **`BUILDLOG.md`**: phase-by-phase checklist of what's built, in progress, or planned
- **`EVIDENCE.md`**: chronological log of decisions, verification steps, and what was tested at each stage
- **`LICENSE`**: MIT

Features are shipped one at a time, each with its own `git add` and commit.

---

## Roadmap

- [ ] Payoneer and Wise wallet options
- [ ] Discord members-only channel paywall (one-time fee)
- [ ] Salary insights widget per role/company, aggregated from scraped data
- [ ] Talent Network: opt-in candidate pool with employer search access
- [ ] Direct career-page scraping fallback for employers without a supported ATS
- [ ] Live-mode Paystack cutover (currently test mode)

---

## License

MIT, see [`LICENSE`](./LICENSE).
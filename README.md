# پرده (Pardeh) — Premium OTT Streaming Platform

A full-stack, Persian-first OTT streaming platform built as a portfolio-grade product:
a cinematic Next.js frontend (fully RTL, accessible, responsive) backed by a real
NestJS API with PostgreSQL, Redis, S3-compatible storage and cookie-based auth.

> **Demo project.** Content, payments, email and media delivery are simulated or
> use public sample assets. There is no licensed content, DRM or real payment
> processing. See [Simulated vs. real](#simulated-vs-real).

---

## Table of Contents

- [Highlights](#highlights)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Demo Credentials](#demo-credentials)
- [Commands](#commands)
- [Architecture](#architecture)
- [API Overview](#api-overview)
- [Testing](#testing)
- [Simulated vs. Real](#simulated-vs-real)
- [Roadmap](#roadmap)
- [Contributing](#contributing)

---

## Highlights

**Public storefront**

- Cinematic homepage with hero banner, trending, popular movies/series, recently
  added, recommended, exclusive, genre rows, curated collections and continue-watching.
- Browse with type/genre/year/rating filters, sorting, search, grid/list views and
  load-more; dedicated search page with suggestions, history and grouped results.
- Rich title detail pages for movies and series (seasons, episodes, cast, crew,
  metadata, reviews, related/recommended) with SEO metadata.
- Immersive video player: play/pause, seek, volume, fullscreen, speed, subtitles,
  audio/quality selectors, skip intro/recap, next-episode countdown, keyboard
  shortcuts and watch-progress persistence.
- My List, Continue Watching, subscription plans, profile management and mock
  authentication (`/login`, `/register`, `/forgot-password`, `/reset-password`).

**Admin dashboard** (`/admin`)

- Overview analytics, titles, series/seasons/episodes, categories, genres,
  collections, people, users, subscriptions, reviews, notifications, analytics
  and settings — with a collapsible sidebar, breadcrumbs, notifications, search
  and responsive navigation.
- Full content CRUD with React Hook Form + Zod validation, bulk actions,
  publish/draft/featured states, image-upload previews and data tables.

**Backend**

- Real authentication: Argon2id hashing, HS256 access JWT, database-backed refresh
  token rotation, HttpOnly cookies, CSRF double-submit protection, RBAC.
- Catalog, playback authorization (age/subscription/stream limits), subscriptions
  with a mock payment provider and idempotent webhooks, engagement (watchlist,
  progress, reactions, reviews), media uploads, notifications, analytics, audit
  logging and health checks.

**Design system**

- Reusable, strongly typed components across `components/ui`, `components/streaming`
  and `components/admin` — Radix primitives, Tailwind CSS, Motion animations,
  reduced-motion support, keyboard navigation and WCAG-minded contrast/focus.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4 |
| UI | shadcn/ui-style components, Radix UI, Lucide React, Motion, Embla Carousel |
| State & forms | Zustand, React Hook Form, Zod, TanStack Table |
| Data viz | Recharts |
| Frontend tooling | Vitest, React Testing Library, ESLint |
| Backend | NestJS 12 (ESM), TypeScript (strict), Zod, Swagger/OpenAPI |
| Database | PostgreSQL 16, Prisma 7 (`@prisma/adapter-pg`) |
| Infra | Redis + BullMQ, MinIO (S3-compatible), Mailpit, Docker Compose |
| Backend tooling | Vitest, Supertest (e2e), oxlint |

---

## Repository Structure

```text
.
├── src/                         # Next.js frontend
│   ├── app/
│   │   ├── (public)/            # Storefront routes
│   │   ├── (auth)/              # Auth + profile selection
│   │   ├── (player)/            # Immersive watch route
│   │   ├── admin/               # Admin dashboard routes
│   │   └── api/v1/[...path]/    # Same-origin BFF proxy → NestJS API
│   ├── components/              # ui / shared / layout / streaming / admin
│   ├── features/                # Feature-oriented screens & interactions
│   ├── services/                # Typed service interfaces + mock & API adapters
│   ├── stores/                  # Zustand persisted state
│   ├── lib/                     # api client, formatters, constants, validations
│   ├── hooks/                   # Shared client hooks
│   ├── data/mock/               # Centralized demo catalog & admin data
│   ├── types/                   # Domain types
│   └── config/                  # Brand / site / navigation config
├── backend/                     # NestJS API (own package.json)
│   ├── prisma/                  # Schema, migrations, seed, demo snapshot
│   ├── src/                     # Modules: auth, catalog, playback, subscriptions…
│   └── test/                    # e2e suite (supertest + real Postgres/Redis)
├── tests/                       # Frontend Vitest tests
├── docs/                        # Development progress & notes
├── scripts/                     # Asset generation helpers
├── docker-compose.yml           # Postgres, Redis, MinIO, Mailpit, api, worker
└── .env.example                 # Frontend env template
```

---

## Quick Start

### Prerequisites

- **Node.js 24+** and **npm**
- **Docker Desktop** (for PostgreSQL, Redis, MinIO, Mailpit)
- FFmpeg on the host only if you run video processing locally

### 1. Start infrastructure

From the repository root:

```bash
docker compose up -d postgres redis minio minio-init mailpit
```

Ports: Postgres `55432`, Redis `56379`, MinIO `59000`/`59001`, Mailpit `51025`/`58025`.

### 2. Set up the backend

```bash
cd backend
cp .env.example .env          # then fill in secrets (see Environment Variables)
npm install
npx prisma generate
npx prisma migrate deploy     # or: npx prisma migrate dev
npx tsx prisma/seed.ts --reset
npm run dev                   # builds, then runs API + worker in watch mode
```

`npm run dev` builds once (`prisma generate` + `nest build`) and then runs the API
(`http://localhost:4000/api/v1`) and the BullMQ worker together with live reload.
Press `Ctrl+C` to stop both.

Prefer separate terminals? Run each process on its own:

```bash
npm run start:dev             # API only (watch)
npm run start:worker          # worker only (builds, then runs dist/worker.js)
```

- Health: `http://localhost:4000/api/v1/health`
- Swagger: `http://localhost:4000/api/v1/docs`

### 3. Set up the frontend

From the repository root:

```bash
cp .env.example .env.local    # API_URL + NEXT_PUBLIC_API_MODE
npm install --legacy-peer-deps
npm run dev                   # http://localhost:3000
```

Handy root scripts: `npm run infra` starts the Docker services, and
`npm run backend` runs the backend dev runner from the repository root.

Open `http://localhost:3000`. The storefront reads catalog data from the API through
the same-origin BFF proxy and falls back to the bundled demo catalog if the API is
unreachable.

---

## Environment Variables

### Frontend (`.env.local`)

| Variable | Default | Description |
| --- | --- | --- |
| `API_URL` | `http://localhost:4000` | Server-side base URL of the NestJS API (used by BFF proxy + Server Components). Never exposed to the browser. |
| `NEXT_PUBLIC_API_MODE` | `auto` | `auto` (API with demo fallback), `mock` (bundled demo only), `api` (force API). |

### Backend (`backend/.env`)

See [`backend/.env.example`](backend/.env.example) for the full list. Key values:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (local port `55432`) |
| `REDIS_URL` | Redis connection string (local port `56379`) |
| `JWT_SECRET`, `STORAGE_SIGNING_KEY`, `PAYMENT_WEBHOOK_SECRET` | Secrets — generate strong values |
| `ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD` | Seeded admin account (password 12+ chars) |
| `SEED_DEMO_PASSWORD` | Shared password for seeded demo users |
| `CORS_ORIGINS` | Allowed frontend origins (default `http://localhost:3000`) |
| `S3_*` | MinIO/S3 storage configuration |

`validateEnv` fails fast at boot if anything is missing or invalid. **Never commit `.env`.**

---

## Demo Credentials

Seeded users share `SEED_DEMO_PASSWORD` (default `Pardeh@1234`).

| Role | Email | Password |
| --- | --- | --- |
| Member | `armin@pardeh.example` | `SEED_DEMO_PASSWORD` |
| Admin | `admin@pardeh.example` | `ADMIN_BOOTSTRAP_PASSWORD` |

If you change `ADMIN_BOOTSTRAP_PASSWORD`, re-run the seed so the stored hash matches.

---

## Commands

### Frontend (repository root)

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # serve production build
npm run lint       # ESLint
npm run typecheck  # strict TypeScript check
npm test           # Vitest + React Testing Library
```

### Backend (`backend/`)

```bash
npm run dev              # build + API + worker (watch mode) — recommended
npm run start:dev        # API only (watch)
npm run start:worker     # worker only (builds, then runs dist/worker.js)
npm run build            # prisma generate + nest build
npm run lint             # oxlint (type-aware)
npm test                 # Vitest unit tests
RUN_E2E=true npm run test:e2e   # e2e (needs Docker stack + migrated DB)
npx prisma migrate deploy
npx tsx prisma/seed.ts --reset
```

### Root convenience scripts

```bash
npm run infra    # start Postgres, Redis, MinIO + init, Mailpit via Docker Compose
npm run backend  # run the backend dev runner (API + worker) from the repo root
```

---

## Architecture

### Frontend

- **Server Components by default**, client components only where interaction requires
  them. Routes are grouped into `(public)`, `(auth)`, `(player)` and `admin`.
- **Feature-oriented**: screens live in `features/*`; reusable UI in `components/*`.
- **Data access is separated from UI**: `services/interfaces` defines contracts,
  `services/mock` and `services/api` provide adapters.
- **BFF proxy** (`src/app/api/v1/[...path]/route.ts`) forwards browser calls to the
  NestJS API so auth cookies stay first-party and the client bundle never needs the
  backend hostname. It preserves cookies, CSRF headers and idempotency keys.
- **Typed API client** (`src/lib/api/client.ts`): same-origin, `credentials: include`,
  double-submit CSRF header, `{ success, data }` unwrapping, `ApiError`
  normalization and refresh-once on `401`. Tokens are never stored in JS storage.
- **State**: Zustand persists user/admin state to `localStorage`. The catalog hydrates
  from the API on load without overwriting local admin edits (`catalogDirty`).

### Backend

```text
backend/src/
  main.ts              # bootstrap (api/v1 prefix, helmet, compression, CORS, Swagger)
  worker.ts            # standalone BullMQ worker
  app.module.ts        # composition root (guards, interceptors, filters)
  common/              # decorators, filters, middleware, utils, zod pipe
  config/              # env schema + validation
  database/            # PrismaService + demo seed
  infrastructure/      # email, queue connection
  modules/
    auth/              # register/login/refresh/logout/sessions/RBAC
    catalog/           # public catalog + admin content CRUD + taxonomy
    profiles/          # multi-profile accounts, kids profiles
    engagement/        # watchlist, progress, reactions, reviews, moderation
    subscriptions/     # plans, subscriptions, mock payments, entitlements
    media/             # presigned uploads, validation, storage, queue
    playback/          # entitlement/age/stream checks, playback sessions
    notifications/     # in-app + email notifications, scheduling
    analytics/         # database-backed dashboard analytics
    settings/          # public/admin settings + reset-demo
    audit/             # admin mutation audit log
  health/              # Terminus health checks (db, redis, storage)
```

Global guard order: `ThrottlerGuard` → `AuthGuard` → `CsrfGuard` → `AuthorizationGuard`.
Every response is wrapped as `{ success: true, requestId, data }`; errors as
`{ success: false, requestId, timestamp, error: { code, message, details? } }`.

### Auth model

- Cookies: `pardeh_access` (HttpOnly), `pardeh_refresh` (HttpOnly), `pardeh_csrf` (readable).
- Unsafe cookie-authenticated requests must send `X-CSRF-Token` equal to `pardeh_csrf`
  and a matching `Origin`. Bearer-token requests bypass CSRF.

---

## API Overview

- Base URL: `http://localhost:4000/api/v1`
- Swagger UI: `http://localhost:4000/api/v1/docs`
- Health: `GET /api/v1/health`

Selected endpoints:

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| Catalog | `GET /catalog/home`, `GET /titles`, `GET /titles/:slug`, `GET /titles/:id/related`, `GET /search`, `GET /catalog/genres`, `GET /catalog/categories`, `GET /catalog/collections` |
| Engagement | watchlist, watch progress, reactions, reviews |
| Playback | `POST /playback/start`, progress/end reporting |
| Subscriptions | `GET /plans`, checkout, mock payment confirmation |
| Admin | `/admin/titles`, `/admin/series`, `/admin/categories`, `/admin/genres`, `/admin/collections`, `/admin/people`, `/admin/users`, `/admin/subscriptions`, `/admin/reviews`, `/admin/notifications`, `/admin/analytics/*`, `/admin/settings` |

The frontend calls these through the BFF at `/api/v1/*`.

---

## Testing

### Frontend

```bash
npm test
```

Covers reusable UI components, auth validation, mock/API catalog adapters, API client
behavior (envelope, errors, CSRF, refresh-once), and Zustand state (watchlist,
progress, CRUD, profiles, moderation, persistence, catalog hydration, reset).

### Backend

```bash
cd backend
npm test                       # unit tests
RUN_E2E=true npm run test:e2e  # e2e (real Postgres + Redis)
```

Unit tests cover utilities, password hashing, JWT, permission policy, auth schemas,
payments, upload validation and playback authorization. E2E covers the auth lifecycle,
CSRF, RBAC, admin content CRUD, watchlist, idempotent subscription purchase and
playback authorization.

---

## Simulated vs. Real

**Real**

- PostgreSQL schema, migrations and Prisma data access.
- Authentication, password hashing, sessions, refresh-token rotation, RBAC.
- Catalog and admin CRUD, watchlist/progress/reviews, subscription lifecycle with
  entitlements, playback authorization, storage abstraction, queues, analytics,
  audit logging and health checks.

**Simulated / demo-only**

- **Payments** — a `MockPaymentProvider` signs checkout tokens and webhooks with HMAC;
  subscriptions only activate on verified confirmation. No money moves.
- **Email** — captured by Mailpit locally; no third-party provider is configured.
- **Video / DRM** — playback returns clearly-labelled public demo assets. No licensed
  content, DRM, transcoding or adaptive bitrate.
- **Ratings, view counts, watch hours and analytics** — seeded demo data.
- **Image upload previews** — local browser previews (plus presigned upload plumbing
  in the backend); no production CDN.

Do not treat this as production payment, DRM or distribution infrastructure.

---

## Roadmap

- Move auth, profiles, watchlist/progress, subscriptions/checkout and admin CRUD
  screens from the local store onto the typed API client (plumbing is in place).
- Wire the media processing pipeline end-to-end with FFmpeg/HLS on real uploads.
- Add Playwright end-to-end coverage for critical storefront and admin flows.
- Expand i18n beyond Persian-first (translation structure is ready for English/LTR).

See [`docs/DEVELOPMENT_PROGRESS.md`](docs/DEVELOPMENT_PROGRESS.md) for detailed milestone notes.

---

## Contributing

- Follow **Conventional Commits** (e.g. `feat(catalog): …`, `fix(auth): …`).
- Keep changes focused and run the relevant checks before committing:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

- Never commit `.env` files, secrets, `node_modules`, `dist`, or generated Prisma client.
- Preserve unrelated work; do not force-push shared branches.

---

## License

This project is provided for demonstration and portfolio purposes. Third-party
product names and trademarks belong to their respective owners.

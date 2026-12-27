# Pardeh OTT API

NestJS 12 (ESM) + Prisma 7 + PostgreSQL API for the Pardeh streaming platform.
This service is a **real backend**: real PostgreSQL, real migrations, real
authentication/sessions, RBAC, subscriptions, mock-but-realistic payment flow,
object storage, background workers and database-backed analytics. Only the
external providers that require credentials are mocked (see
[Simulated vs. real](#simulated-vs-real)).

## Stack

- NestJS 12 (ESM, `NodeNext`), TypeScript strict, Zod DTO validation
- PostgreSQL 16 + Prisma 7 (`@prisma/adapter-pg` driver adapter)
- Redis + BullMQ (caching, media processing, scheduled jobs)
- S3-compatible object storage (MinIO locally, S3 in production)
- Custom HS256 access JWT + database-backed refresh-token rotation
- Argon2id password hashing, HttpOnly cookie sessions, CSRF double-submit
- Swagger / OpenAPI at `/api/v1/docs`

## Architecture

```
src/
  main.ts                     # HTTP bootstrap (prefix api/v1, swagger, security)
  worker.ts                   # standalone BullMQ worker bootstrap
  app.module.ts               # composition root (guards, interceptors, filters)
  common/                     # decorators, filters, middleware, utils, zod pipe
  config/                     # env schema + validation
  database/                   # PrismaService + demo seed (reset-and-seed)
  infrastructure/             # email, queue connection
  modules/
    auth/                     # register/login/refresh/logout/sessions/RBAC
    catalog/                  # public catalog + admin content CRUD + taxonomy
    profiles/                 # multi-profile per account, kids profiles
    engagement/               # watchlist, progress, reactions, reviews, moderation
    subscriptions/            # plans, subscriptions, mock payments, entitlements
    media/                    # presigned uploads, validation, storage, queue
    playback/                 # entitlement/age/stream checks, playback sessions
    notifications/            # in-app + email notifications, scheduling
    analytics/                # database-backed dashboard analytics
    settings/                 # public/admin settings + reset-demo
    audit/                    # admin mutation audit log (global interceptor)
  health/                     # Terminus health checks (db, redis, storage)
  workers/                    # video processing queue consumer
prisma/                       # schema, migration, seed, demo snapshot
test/                         # e2e suite (supertest + real Postgres/Redis)
```

## Requirements

- Node.js 24+
- Docker Desktop (for Postgres, Redis, MinIO, Mailpit)
- FFmpeg on the host only if you run video processing locally

## Environment

Copy the example and fill in secrets:

```bash
cp .env.example .env
```

`validateEnv` fails fast at boot if anything is missing or invalid. Generate
strong values for `JWT_SECRET`, `STORAGE_SIGNING_KEY`, `PAYMENT_WEBHOOK_SECRET`
and `ADMIN_BOOTSTRAP_PASSWORD` (12+ chars). Never commit `.env`.

## Local development

```bash
# 1. Infrastructure (from the repository root)
docker compose up -d postgres redis minio minio-init mailpit

# 2. Install + generate the Prisma client
npm install
npx prisma generate

# 3. Migrate + seed demo data (30 titles, users, plans, reviews, ...)
npx prisma migrate dev --name init
npx tsx prisma/seed.ts --reset

# 4. Run API + worker (one command, watch mode)
npm run dev                # builds once, then runs API + worker with live reload

# or run them separately
npm run start:dev          # API → http://localhost:4000/api/v1
npm run start:worker       # BullMQ consumer (builds, then runs dist/worker.js)
```

> Do not run the worker with `tsx src/worker.ts`: esbuild/tsx does not emit
> decorator metadata, so NestJS dependency injection fails. Use `npm run dev`,
> `npm run start:worker`, or the compiled `npm run start:worker:prod`.

Health: `GET http://localhost:4000/api/v1/health`
Swagger: `http://localhost:4000/api/v1/docs`

## Demo credentials

Seeded users share `SEED_DEMO_PASSWORD` (default `Pardeh@1234`). The demo member
is `armin@pardeh.example`. The admin account uses `ADMIN_BOOTSTRAP_EMAIL` /
`ADMIN_BOOTSTRAP_PASSWORD`; if you change `ADMIN_BOOTSTRAP_PASSWORD`, re-run the
seed so the stored hash matches.

## Tests

```bash
npm run lint          # oxlint (type-aware)
npm test              # Vitest unit tests (utils, auth, policy, payments, media, playback)
npm run build         # prisma generate + nest build

# e2e (requires the Docker stack + a migrated/seeded database)
RUN_E2E=true npm run test:e2e
```

The e2e suite covers the auth lifecycle (register/refresh/logout/CSRF), RBAC on
admin routes, admin content CRUD, watchlist, mock subscription purchase with
idempotency, and playback authorization.

## Useful commands

```bash
npx prisma validate
npx prisma migrate deploy       # production migrations
npx tsx prisma/seed.ts          # idempotent seed (no reset)
npx tsx prisma/seed.ts --reset  # wipe + reseed demo data
```

Admins can also reset demo data from the dashboard via
`POST /api/v1/admin/settings/reset-demo`.

## Docker

The root `docker-compose.yml` runs Postgres (`55432`), Redis (`56379`), MinIO
(`59000`/`59001`), Mailpit (`51025`/`58025`) and the `api` + `worker` services.
Images are pinned; `postgres:16-bookworm` and `axllent/mailpit:v1.25.1` are used
because the newest tags can fail on some local Docker/CPU combinations.

## Simulated vs. real

Real: PostgreSQL schema/migrations, Prisma data access, authentication and
password hashing, sessions and refresh rotation, RBAC/permissions, catalog and
admin CRUD, watchlist/progress/reviews, subscription lifecycle with
entitlements, playback authorization, storage abstraction, queues, analytics,
audit logging, health checks.

Simulated (frontend-only / no credentials required):

- **Payments** — a `MockPaymentProvider` signs checkout tokens and webhooks with
  HMAC. Subscriptions are only activated by a verified webhook/confirmation, so
  the frontend cannot self-activate a paid plan.
- **Email** — delivery is captured by Mailpit locally; no third-party provider is
  configured.
- **Video processing / DRM** — the FFmpeg/HLS worker pipeline is wired but demo
  catalogs point at public sample assets. There is no licensed content and no
  DRM; playback returns clearly-labelled demo URLs.

Do not treat this as production payment, DRM or distribution infrastructure.

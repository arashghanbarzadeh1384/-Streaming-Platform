# Pardeh — Development Progress

Tracking the backend, database, infrastructure and frontend-integration work
on `feat/ott-backend`.

Remote: `https://github.com/arashghanbarzadeh1384/-Streaming-Platform.git`
Base: `2f611dd first commit`

## Environment verified in this session

- PostgreSQL 16 (Docker, host port `55432`) — healthy
- Redis 7 (Docker, host port `56379`) — healthy
- MinIO (Docker, host port `59000`) — healthy, buckets created
- Mailpit `v1.25.1` (Docker, host port `51025`) — healthy
- Prisma migration `20261227075905_init` applied
- Demo seed: 30 titles (20 movies / 10 series), 78 episodes, 10 genres,
  8 categories, 5 collections, 33 people, 16 users, 12 reviews, 4 plans

## Milestones

### 1 — Infra + repository hygiene

- Added `docker-compose.yml` (Postgres, Redis, MinIO + init, Mailpit, api, worker)
  with persistent volumes and health checks.
- Updated `.gitignore` for backend artifacts/secrets; preserved `.env.example`.
- Excluded `backend` from the Next.js `tsconfig.json` so root typecheck/build
  does not scan Nest sources.
- Pinned `postgres:16-bookworm` and `axllent/mailpit:v1.25.1` (newest images
  crashed with `exec format error` / segfault on this host).

### 2 — Database, migrations and seed

- Prisma schema (identity, profiles, content, media, playback, engagement,
  subscriptions/payments, notifications, admin/audit).
- Initial migration generated and applied.
- `prisma/seed.ts` + `src/database/demo-seed.ts` with a full demo snapshot and a
  `--reset` mode; `POST /admin/settings/reset-demo` reuses it.

### 3 — Backend application

- Composition root (`app.module.ts`) with `ConfigModule` validation,
  `ScheduleModule`, `ThrottlerModule`, BullMQ root, `AuthorizationModule`.
- Global guard order: `ThrottlerGuard` → `AuthGuard` → `CsrfGuard` →
  `AuthorizationGuard`; global `ResponseInterceptor`, `AuditInterceptor`,
  `GlobalExceptionFilter`.
- `main.ts`: `api/v1` prefix, helmet, compression, cookie-parser, CORS with
  credentials, Swagger at `/api/v1/docs`, default port `4000`.
- Modules: auth, catalog (public + admin), profiles, engagement, subscriptions,
  media, playback, notifications, analytics, settings, audit, health.

### 4 — Security hardening

- `CsrfGuard` now requires the `x-csrf-token` header to match the (non-HttpOnly)
  `pardeh_csrf` cookie for cookie-authenticated unsafe methods, and still checks
  `Origin` against `CORS_ORIGINS` when present. Bearer requests bypass CSRF.
- Verified: cookie-authenticated `POST /auth/logout` without a token → `403`.

### 5 — Tests + quality

- Unit tests (Vitest): utils (Persian normalization, slugify, durations),
  Argon2 password hashing/verification, JWT sign/verify/tamper, permission
  policy, auth schemas, mock payment provider, upload validation, playback
  authorization (age/subscription/stream limits).
- E2E (supertest + real Postgres/Redis): auth lifecycle + refresh rotation +
  CSRF, invalid credentials, RBAC rejection, admin content CRUD, watchlist,
  mock subscription purchase with idempotency, playback authorization.

Results: `tsc` clean, `oxlint` clean, 28 unit tests pass, 12 e2e tests pass,
`nest build` succeeds.

## Known limitations / outstanding

- Frontend integration (typed API client + Next BFF proxy + wiring pages) is
  the remaining milestone and is in progress.
- E2E tests are gated behind `RUN_E2E=true` because they need the Docker stack.
- Media processing requires FFmpeg in the worker image (added in the Dockerfile).
- No licensed content/DRM; playback returns clearly-labelled demo assets.

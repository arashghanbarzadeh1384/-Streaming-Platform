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

### 6 -- Frontend integration (BFF + typed API client + catalog hydration)

- `src/app/api/v1/[...path]/route.ts`: same-origin Backend-for-Frontend proxy
  that forwards method, query, body, cookies, `origin`, `x-csrf-token`,
  `x-request-id` and `idempotency-key` to the NestJS API and preserves the
  upstream `Set-Cookie` chain. The browser never needs the backend hostname.
- `src/lib/api/client.ts`: typed browser client (same-origin, `credentials:
  include`) that attaches the double-submit CSRF header, unwraps the
  `{ success, data }` envelope, normalizes failures to `ApiError`, and
  refreshes the access token once on `401`. Tokens are never kept in JS storage.
- `src/lib/api/server.ts` + `src/services/api/server-catalog-service.ts`:
  server-only fetch helpers used by Server Components / `generateMetadata`,
  with a bundled-demo fallback so builds and static rendering never depend on a
  running API.
- `src/services/api/catalog-service.ts`: `CatalogService` adapter over the API
  that transparently falls back to the mock service, plus
  `fetchCatalogSnapshot()` for store hydration.
- Store: added `catalogSource`, `catalogSyncedAt` and `catalogDirty`. A `set`
  wrapper marks the catalog dirty on any local CRUD; `useCatalogSync()` hydrates
  the store from the API on load but skips when local edits exist, so admin work
  is never silently overwritten. A "catalog source" card in admin settings
  exposes manual sync and demo reset.
- Data-source mode via `NEXT_PUBLIC_API_MODE` (`auto` | `mock` | `api`) and the
  server-side `API_URL`; see `.env.example`.
- Added tests for the client (unwrap, error mapping, CSRF header, refresh-once)
  and the catalog adapter (mapping, fallback, snapshot). Scoped root Vitest to
  `tests/**` and excluded `backend/**` from the frontend ESLint config.

Verified: root `tsc --noEmit` clean, `eslint` clean, 28 Vitest tests pass,
`next build` succeeds, and the BFF proxy served `/api/v1/catalog/home`,
paginated `/api/v1/titles`, and a `404` error envelope from the live Nest API
while `/title/[slug]` rendered with API-backed metadata.

## Known limitations / outstanding

- Public catalog reads are API-backed; the remaining incremental work is to move
  auth, profiles, watchlist/progress, subscriptions/checkout and the admin CRUD
  screens from the local Zustand store onto the typed client (the plumbing is in
  place, only the per-screen wiring remains).
- The admin CRUD demo still writes to the persisted local store, not the API;
  use the catalog-source card to sync or reset.
- E2E tests are gated behind `RUN_E2E=true` because they need the Docker stack.
- Media processing requires FFmpeg in the worker image (added in the Dockerfile).
- No licensed content/DRM; playback returns clearly-labelled demo assets.

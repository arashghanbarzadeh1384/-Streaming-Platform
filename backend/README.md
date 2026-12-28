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
    tmdb/                     # TMDB proxy client, mapper, search/discovery + import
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

TMDB is optional. Add `TMDB_READ_ACCESS_TOKEN` (v4 read token, preferred) or
`TMDB_API_KEY` (v3 fallback) to `backend/.env` to enable the `/tmdb` endpoints.
All other `TMDB_*` settings have safe defaults (see `.env.example`).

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
is `user1@pardeh.example`. The admin account uses `ADMIN_BOOTSTRAP_EMAIL` /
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
- **Video processing / DRM** — the FFmpeg/HLS worker pipeline is wired and the
  storefront plays whatever `playback/start` returns. Demo catalogs point at a
  clearly-labelled public sample MP4 (`Episode.sourceUrl` / `Title.trailerUrl`), so
  `isDemoAsset` is `true` until a real `MediaAsset` is uploaded. There is no licensed
  content and no DRM.

## TMDB integration

`TmdbModule` (`src/modules/tmdb/`) owns all TMDB access. The token is read from
`ConfigService` and never leaves the backend.

| Endpoint | Description |
| --- | --- |
| `GET /tmdb/home` | Storefront home bundle: trending, popular/top-rated movies & TV, upcoming, genres |
| `GET /tmdb/discover?type=&genre=&year=&minRating=&sort=&page=` | Filtered discover for movies/series |
| `GET /tmdb/movies/popular?page=` | Popular movies (`fa-IR`, region `IR`) |
| `GET /tmdb/tv/popular?page=` | Popular TV series |
| `GET /tmdb/trending?window=day\|week&mediaType=all\|movie\|tv&page=` | Trending movies/TV |
| `GET /tmdb/genres?mediaType=movie\|tv\|series` | Genre list |
| `GET /tmdb/search?q=&type=multi\|movie\|series&page=` | Multi-search (movies + TV) |
| `GET /tmdb/movies/:id` | Movie details (cast, crew, certification, trailer) |
| `GET /tmdb/tv/:id` | TV details (cast, creators, seasons, certification, trailer) |
| `GET /tmdb/tv/:id/seasons/:seasonNumber` | Season details + episodes |
| `GET /tmdb/tv/:id/seasons/:seasonNumber/episodes/:episodeNumber` | Episode details |
| `POST /tmdb/import` | Public storefront on-demand import (always publishes; throttled 20/min) |
| `POST /admin/tmdb/import` | Import a movie/series into the local catalog (admin, `titles.create`) |

Import body: `{ "mediaType": "movie" | "series", "tmdbId": 550, "publish": false,
"seasons": [1], "includeSpecials": false }`. Import is transactional and
idempotent via the deterministic slug `tmdb-movie-<id>` / `tmdb-tv-<id>`; it
upserts `Title`, `Movie`/`Series`, `Season`, `Episode`, `TitleTranslation`,
`Genre` links and `TitleCredit` rows. Existing episode `sourceUrl` values are
never overwritten. Imported titles default to `DRAFT`; video playback requires
uploading a real media asset afterwards.

The storefront uses `POST /tmdb/import` with `{ "mediaType", "tmdbId" }` (no
`publish` field — it always publishes) when a visitor plays, bookmarks, likes or
reviews a live TMDB title. The admin endpoint keeps its `DRAFT` default.

Localization: requests use `TMDB_LANGUAGE` (`fa-IR`) first; when no Persian
translation exists (or overview/title is empty), the service fetches
`TMDB_FALLBACK_LANGUAGE` (`en-US`) and uses it. Images are returned as full
`https://image.tmdb.org/t/p/...` URLs.

Rate limits and failures: responses are cached in memory (`TMDB_CACHE_TTL_SECONDS`),
requests are spaced, `429` is retried honoring `Retry-After`, `5xx`/network
errors are retried up to `TMDB_MAX_RETRIES`, and errors map to stable codes:
`TMDB_NOT_CONFIGURED`, `TMDB_UNAUTHORIZED`, `TMDB_NOT_FOUND`,
`TMDB_RATE_LIMITED`, `TMDB_UNAVAILABLE`. Public `/tmdb` routes are throttled at
60 requests/minute per client.

Manual check (with the backend running and a token configured):

```bash
curl "http://localhost:4000/api/v1/tmdb/movies/popular?page=1"
curl "http://localhost:4000/api/v1/tmdb/search?q=breaking%20bad&type=multi"
```

---

## Playback flow

`POST /playback/start` authorizes the request (profile ownership, published title,
availability window, age restriction, active subscription, simultaneous-stream
limit), opens a `PlaybackSession`, and returns:

- `playbackUrl` — a signed private-storage URL when a processed `MediaAsset` exists,
  otherwise the stored `episode.sourceUrl` / `title.trailerUrl` (with `isDemoAsset: true`);
- `qualities` — only resolutions that were actually produced (a single `auto` when
  nothing was transcoded, so the UI hides the selector);
- `subtitles` / `audioTracks` — only real tracks (empty for the demo seed);
- `sessionId` and `expiresIn` for progress reporting.

`PATCH /playback/:sessionId/progress` persists `WatchProgress` and refreshes the
session heartbeat; `POST /playback/:sessionId/end` closes it. `GET /watch-progress?profileId=`
is the source of truth for continue-watching.

To exercise the real (non-demo) pipeline, upload an MP4 through the media API
(presigned URL + `complete`), let the worker produce HLS renditions, then
`playback/start` returns a signed rendition URL for that title/episode.

Do not treat this as production payment, DRM or distribution infrastructure.

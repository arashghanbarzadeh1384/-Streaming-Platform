# پرده (Pardeh) — Premium OTT Streaming Platform

A production-quality, frontend-only Persian OTT experience built with Next.js App Router, React, TypeScript, Tailwind CSS, and a reusable design system. The interface is Persian-first, fully RTL, responsive, accessible, and backed by typed mock services plus persisted client state.

## Features

- Cinematic public site: homepage, browse, search, title details, player, My List, Continue Watching, plans, profiles, and mock authentication flows.
- Complete admin dashboard: overview analytics, titles, series/seasons/episodes, categories, genres, collections, people, users, subscriptions, reviews, notifications, analytics, and settings.
- Functional frontend state: watchlist, watch progress, likes, profiles, mock auth roles, search history, CRUD flows, moderation, bulk actions, filters, sorting, pagination, and demo-data reset.
- Persian RTL UI with Vazirmatn, logical CSS spacing, keyboard-friendly controls, focus states, semantic landmarks, reduced-motion support, and accessible dialogs/menus.
- Mock catalog with 20 movies, 10 series, multi-season episode data, 10 genres, 8 categories, 5 collections, 15 users, reviews, plans, subscriptions, notifications, and people.

## Architecture

```text
src/
  app/                 App Router routes, layouts, loading/error boundaries
    (public)/          Public streaming experience
    (auth)/            Standalone mock authentication and profile selection
    (player)/          Immersive watch route
    admin/             Independent admin dashboard routes
  components/
    ui/                Reusable Radix/shadcn-style primitives
    shared/            Cross-feature shell components
    layout/            Public header/footer
    streaming/         Hero, cards, carousels, rating, trailer, progress UI
    admin/             Sidebar, headers, data table, stat/chart cards, forms
  features/            Feature-oriented screens and business interactions
  services/            Typed service interfaces + mock adapters
  stores/              Zustand persisted application state
  data/mock/           Centralized realistic mock catalog and admin data
  lib/                 Formatting, constants, validation schemas, utilities
  hooks/               Shared client hooks
  types/               Strict domain types
  config/              Brand/site/navigation configuration
```

UI components consume typed service contracts and store actions rather than embedding mock records. Replacing the mock adapters with API-backed implementations can preserve most presentation code.

## Main Reusable Components

- Core UI: `Button`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `RadioGroup`, `Badge`, `Avatar`, `Tooltip`, `DropdownMenu`, `Dialog`, `Sheet`, `Tabs`, `Accordion`, `Popover`, `Calendar`, `Pagination`, `Skeleton`, `EmptyState`, `ErrorState`, and `ConfirmDialog`.
- Streaming UI: `SiteHeader`, `SiteFooter`, `HeroBanner`, `MovieCard`, `ContentCarousel`, `ContentGrid`, `Rating`, `EpisodeCard`, `ContinueWatchingCard`, `TrailerModal`, and video player controls.
- Admin UI: `AdminShell`, `AdminHeader`, `AdminPageHeader`, `StatCard`, `ChartCard`, `DataTable`, `TableToolbar`, `BulkActionToolbar`, `FormSection`, `FormField`, `ImageUpload`, and `StatusBadge`.

## Getting Started

Requirements: Node.js 24.15+ (Vitest 5 + jsdom 31), npm.

```bash
npm install --legacy-peer-deps
npm run dev
```

Open `http://localhost:3000`.

### Commands

```bash
npm run dev        # local development server
npm run build      # production build
npm run start      # serve production build
npm run lint       # ESLint
npm run typecheck  # strict TypeScript check
npm test           # Vitest + React Testing Library
```

## Demo Credentials

- Member: `armin@pardeh.example` / `Pardeh@1234`
- Admin: use an email containing `admin`, for example `admin@pardeh.example` / `Pardeh@1234`

Admin routes are directly accessible in this frontend-only demo. Role detection is simulated in client state and is not a security boundary.

## Frontend-Only / Simulated Areas

- Authentication, profile sessions, admin roles, and authorization are mock client flows.
- All catalog, users, subscriptions, reviews, notifications, analytics, and CRUD operations use local mock data.
- State persists in `localStorage` under `pardeh-app-store`; Admin → Settings includes reset-demo-data.
- Video playback uses public demo MP4 sources and clearly labels the experience as demo-only. No DRM, transcoding, adaptive bitrate, or real streaming infrastructure exists.
- Plan checkout, payment success, and payment failure are simulated; no money moves.
- Image upload previews are local browser previews; no upload server exists.
- Ratings, view counts, watch hours, and analytics are demo data.

## Testing

Vitest and React Testing Library cover:

- Auth Zod schemas and password/terms validation.
- Mock catalog filtering, sorting, search, related titles, collections, and categories.
- Zustand watchlist, progress, title/season/episode CRUD, profiles, reviews, subscriptions, notifications, persistence, and reset behavior.
- Reusable UI components, calendar interaction, and data-table search/selection/bulk actions.

## Remaining Limitations

- No backend, database, real auth, real payments, or media pipeline.
- Admin authorization is illustrative only; production use requires server-side access control.
- Browser-based visual QA was limited by the local browser automation runtime; automated checks, typecheck, lint, tests, and production build all pass.

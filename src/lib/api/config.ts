/**
 * Central configuration for talking to the OTT backend.
 *
 * The browser never talks to the NestJS service directly. Instead it calls the
 * same-origin BFF route at {@link API_PREFIX} (`/api/v1/*`), which proxies to the
 * real API. That keeps cookies/CSRF first-party and makes the app portable across
 * environments without baking hostnames into the client bundle.
 */

export const API_PREFIX = "/api/v1";

/** Cookie names issued by the backend auth flow. */
export const CSRF_COOKIE = "pardeh_csrf";
export const CSRF_HEADER = "x-csrf-token";

/**
 * Absolute base URL of the NestJS API, used only from the server (RSC, route
 * handlers). Defaults to the local development port.
 */
export function getServerApiBaseUrl(): string {
  const raw = process.env.API_URL?.trim() || "http://localhost:4000";
  return raw.replace(/\/+$/, "");
}

/**
 * Catalog data source mode.
 * - `auto`  : prefer the API and transparently fall back to the bundled demo data.
 * - `mock`  : always use the bundled demo catalog (fully offline demo).
 * - `api`   : force the API adapter without falling back.
 */
export type ApiMode = "auto" | "mock" | "api";

export function getApiMode(): ApiMode {
  const value = process.env.NEXT_PUBLIC_API_MODE?.trim().toLowerCase();
  return value === "mock" || value === "api" ? value : "auto";
}

export function isApiEnabled(): boolean {
  return getApiMode() !== "mock";
}

import "server-only";
import { getServerApiBaseUrl } from "./config";
import { ApiError, type ApiEnvelope, type ApiErrorBody } from "./types";

export interface ServerFetchOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
  /** Abort the request after this many milliseconds (defaults to 4s). */
  timeoutMs?: number;
  signal?: AbortSignal;
}

/**
 * Server-side counterpart to {@link ApiClient}. Used by Server Components and
 * route handlers to call the NestJS API directly (absolute URL, no CSRF needed).
 * Failures surface as {@link ApiError}; callers decide whether to fall back.
 */
export async function serverApiFetch<T>(path: string, options: ServerFetchOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 4000);
  const headers: Record<string, string> = {};

  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.cookie) headers.cookie = options.cookie;

  try {
    const response = await fetch(`${getServerApiBaseUrl()}/api/v1${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal ?? controller.signal,
      cache: "no-store",
    });

    if (response.status === 204) return undefined as T;
    const text = await response.text();
    const payload = text ? (JSON.parse(text) as unknown) : null;

    if (!response.ok) {
      const errorBody = payload as ApiErrorBody | null;
      throw new ApiError(errorBody?.error?.message ?? response.statusText, {
        status: response.status,
        code: errorBody?.error?.code,
        details: errorBody?.error?.details,
      });
    }

    const envelope = payload as ApiEnvelope<T> | null;
    if (envelope && typeof envelope === "object" && "data" in envelope) return envelope.data;
    return payload as T;
  } finally {
    clearTimeout(timeout);
  }
}

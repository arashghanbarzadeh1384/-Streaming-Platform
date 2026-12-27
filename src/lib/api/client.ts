import { API_PREFIX, CSRF_COOKIE, CSRF_HEADER } from "./config";
import { ApiError, type ApiEnvelope, type ApiErrorBody } from "./types";

type FetchLike = typeof fetch;

export interface RequestOptions extends Omit<RequestInit, "body" | "method"> {
  method?: string;
  body?: unknown;
  /** Skip attaching the CSRF header (e.g. for public/auth bootstrap calls). */
  skipCsrfHeader?: boolean;
  /** Internal flag: prevents infinite refresh loops on a single request. */
  _retried?: boolean;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.split("; ").find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

function isUnsafeMethod(method: string): boolean {
  return !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());
}

function isFormData(value: unknown): value is FormData {
  return typeof FormData !== "undefined" && value instanceof FormData;
}

/**
 * Browser API client for the Pardeh OTT backend.
 *
 * Responsibilities:
 * - Talk to the same-origin BFF (`/api/v1/*`) with credentials included.
 * - Attach the double-submit CSRF header for unsafe cookie-authenticated calls.
 * - Unwrap the `{ success, data }` envelope and normalize failures to {@link ApiError}.
 * - Transparently refresh the access token once on a `401` and replay the request.
 *
 * Tokens are never stored in JS-accessible storage; the backend issues HttpOnly
 * cookies and the client only reads the non-sensitive CSRF cookie.
 */
export class ApiClient {
  private refreshing: Promise<boolean> | null = null;

  constructor(
    private readonly baseUrl: string = API_PREFIX,
    private readonly fetcher: FetchLike = (...args) => fetch(...args),
  ) {}

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const method = (options.method ?? "GET").toUpperCase();
    const headers = new Headers(options.headers);
    let body: BodyInit | undefined;

    if (options.body !== undefined && method !== "GET" && method !== "HEAD") {
      if (isFormData(options.body)) {
        body = options.body;
      } else {
        headers.set("content-type", "application/json");
        body = JSON.stringify(options.body);
      }
    }

    if (isUnsafeMethod(method) && !options.skipCsrfHeader) {
      const token = readCookie(CSRF_COOKIE);
      if (token) headers.set(CSRF_HEADER, token);
    }

    const response = await this.fetcher(`${this.baseUrl}${path}`, {
      ...options,
      method,
      headers,
      body,
      credentials: "include",
      cache: "no-store",
    });

    if (response.status === 401 && !options._retried) {
      const refreshed = await this.refresh();
      if (refreshed) {
        return this.request<T>(path, { ...options, _retried: true });
      }
    }

    return this.parse<T>(response);
  }

  get<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  post<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "POST", body });
  }

  put<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "PUT", body });
  }

  patch<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "PATCH", body });
  }

  delete<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }

  /** Attempts a single refresh, de-duplicating concurrent callers. */
  private refresh(): Promise<boolean> {
    if (!this.refreshing) {
      this.refreshing = this.fetcher(`${this.baseUrl}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      })
        .then((response) => response.ok)
        .catch(() => false)
        .finally(() => {
          this.refreshing = null;
        });
    }
    return this.refreshing;
  }

  private async parse<T>(response: Response): Promise<T> {
    if (response.status === 204) return undefined as T;

    const text = await response.text();
    const payload = text ? (JSON.parse(text) as unknown) : null;

    if (!response.ok) {
      const errorBody = payload as ApiErrorBody | null;
      throw new ApiError(errorBody?.error?.message ?? response.statusText ?? "درخواست ناموفق بود.", {
        status: response.status,
        code: errorBody?.error?.code,
        details: errorBody?.error?.details,
      });
    }

    const envelope = payload as ApiEnvelope<T> | null;
    if (envelope && typeof envelope === "object" && "data" in envelope) {
      return envelope.data;
    }
    return payload as T;
  }
}

export const api = new ApiClient();

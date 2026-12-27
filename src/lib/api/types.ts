/** Envelope returned by the backend `ResponseInterceptor` for successful calls. */
export interface ApiEnvelope<T> {
  success: true;
  requestId?: string;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  requestId?: string;
  timestamp?: string;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface Paginated<T> {
  items: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Normalized error thrown by the API client so UI code never has to reason about
 * transport vs. domain failures.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, options: { status: number; code?: string; details?: unknown }) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code ?? "UNKNOWN";
    this.details = options.details;
  }
}

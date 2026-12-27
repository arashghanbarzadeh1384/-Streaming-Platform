import { NextResponse, type NextRequest } from "next/server";
import { getServerApiBaseUrl } from "@/lib/api/config";

/**
 * Same-origin Backend-for-Frontend proxy.
 *
 * The browser calls `/api/v1/*`; this handler forwards the request to the NestJS
 * API so that auth cookies stay first-party and the client bundle never needs to
 * know the backend hostname. Cookies, CSRF headers and idempotency keys are
 * forwarded verbatim, and the upstream `Set-Cookie` chain is preserved.
 */

const FORWARD_REQUEST_HEADERS = [
  "cookie",
  "origin",
  "referer",
  "authorization",
  "accept-language",
  "x-csrf-token",
  "x-request-id",
  "idempotency-key",
  "content-type",
] as const;

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;

  const safeSegments = path.filter((segment) => segment && segment !== "." && segment !== "..");
  if (safeSegments.length === 0) {
    return NextResponse.json(
      { success: false, error: { code: "BAD_REQUEST", message: "مسیر درخواست نامعتبر است." } },
      { status: 400 },
    );
  }

  const target = `${getServerApiBaseUrl()}/api/v1/${safeSegments.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let body: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.arrayBuffer();
  }

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
    });

    const responseHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) responseHeaders.set("content-type", contentType);

    for (const cookie of upstream.headers.getSetCookie()) {
      responseHeaders.append("set-cookie", cookie);
    }

    const payload = await upstream.arrayBuffer();
    return new NextResponse(payload, { status: upstream.status, headers: responseHeaders });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UPSTREAM_UNAVAILABLE",
          message: "ارتباط با سرویس محتوا برقرار نشد.",
        },
      },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
export const OPTIONS = proxy;

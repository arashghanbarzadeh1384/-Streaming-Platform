import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

describe("ApiClient", () => {
  beforeEach(() => {
    document.cookie = "pardeh_csrf=";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("unwraps the success envelope", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      jsonResponse({ success: true, requestId: "r1", data: { id: "t-1" } }),
    );
    const client = new ApiClient("/api/v1", fetcher as unknown as typeof fetch);

    await expect(client.get<{ id: string }>("/titles/t-1")).resolves.toEqual({ id: "t-1" });
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/titles/t-1",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("normalizes error responses into ApiError", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      jsonResponse(
        { success: false, error: { code: "TITLE_NOT_FOUND", message: "یافت نشد." } },
        { status: 404, statusText: "Not Found" },
      ),
    );
    const client = new ApiClient("/api/v1", fetcher as unknown as typeof fetch);

    const error = await client.get("/titles/missing").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 404,
      code: "TITLE_NOT_FOUND",
    });
  });

  it("attaches the CSRF header for unsafe methods and a JSON body", async () => {
    document.cookie = "pardeh_csrf=token-123";
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ success: true, data: null }));
    const client = new ApiClient("/api/v1", fetcher as unknown as typeof fetch);

    await client.post("/auth/login", { email: "a@b.c" });

    const [, init] = fetcher.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(headers.get("x-csrf-token")).toBe("token-123");
    expect(headers.get("content-type")).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ email: "a@b.c" }));
  });

  it("refreshes once on 401 and replays the request", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ success: false, error: { code: "UNAUTHORIZED", message: "no" } }, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: null }))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { id: "me" } }));
    const client = new ApiClient("/api/v1", fetcher as unknown as typeof fetch);

    await expect(client.get<{ id: string }>("/auth/me")).resolves.toEqual({ id: "me" });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect((fetcher.mock.calls[1] as [string])[0]).toBe("/api/v1/auth/refresh");
  });
});

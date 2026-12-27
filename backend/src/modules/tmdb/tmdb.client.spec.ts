import { BadGatewayException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { TmdbClient } from './tmdb.client.js';

function createClient(values: Record<string, unknown> = {}): TmdbClient {
  const config = {
    get: (key: string) => values[key],
  } as unknown as ConfigService;
  return new TmdbClient(config);
}

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

describe('TmdbClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('fails clearly when no token is configured', async () => {
    const client = createClient({});
    await expect(client.get('/movie/popular')).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'TMDB_NOT_CONFIGURED' }),
    });
  });

  it('sends a bearer token and default language, and caches responses', async () => {
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ page: 1, results: [] }));
    vi.stubGlobal('fetch', fetcher);
    const client = createClient({ TMDB_READ_ACCESS_TOKEN: 'secret-token' });

    await client.get('/movie/popular', { page: 2 });
    await client.get('/movie/popular', { page: 2 });

    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('language=fa-IR');
    expect(url).toContain('page=2');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer secret-token');
  });

  it('maps 401 to TMDB_UNAUTHORIZED without leaking the token', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, { status: 401 })));
    const client = createClient({ TMDB_READ_ACCESS_TOKEN: 'secret-token' });
    const error = await client.get('/movie/popular').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect(JSON.stringify((error as ServiceUnavailableException).getResponse())).not.toContain('secret-token');
    expect((error as ServiceUnavailableException).getResponse()).toMatchObject({ code: 'TMDB_UNAUTHORIZED' });
  });

  it('maps 404 to TMDB_NOT_FOUND', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, { status: 404 })));
    const client = createClient({ TMDB_READ_ACCESS_TOKEN: 'secret-token' });
    await expect(client.get('/movie/999999')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('retries on 429 and succeeds when the next attempt works', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, { status: 429, headers: { 'retry-after': '0' } }))
      .mockResolvedValueOnce(jsonResponse({ page: 1, results: [{ id: 1 }] }));
    vi.stubGlobal('fetch', fetcher);
    const client = createClient({ TMDB_READ_ACCESS_TOKEN: 'secret-token', TMDB_MAX_RETRIES: 1 });

    const result = await client.get<{ results: Array<{ id: number }> }>('/movie/popular');
    expect(result.results[0].id).toBe(1);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('maps exhausted rate limits to TMDB_RATE_LIMITED', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, { status: 429 })));
    const client = createClient({ TMDB_READ_ACCESS_TOKEN: 'secret-token', TMDB_MAX_RETRIES: 0 });
    await expect(client.get('/movie/popular')).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'TMDB_RATE_LIMITED' }),
    });
  });

  it('maps exhausted 5xx responses to TMDB_UNAVAILABLE', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, { status: 503 })));
    const client = createClient({ TMDB_READ_ACCESS_TOKEN: 'secret-token', TMDB_MAX_RETRIES: 0 });
    await expect(client.get('/movie/popular')).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('supports the v3 api key fallback when no bearer token exists', async () => {
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ results: [] }));
    vi.stubGlobal('fetch', fetcher);
    const client = createClient({ TMDB_API_KEY: 'v3-key' });

    await client.get('/movie/popular');
    const [url] = fetcher.mock.calls[0] as [string];
    expect(url).toContain('api_key=v3-key');
  });
});

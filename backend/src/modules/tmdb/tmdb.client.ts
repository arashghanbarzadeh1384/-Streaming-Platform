import {
  BadGatewayException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProxyAgent } from 'undici';

interface CacheEntry {
  value: unknown;
  expiresAt: number;
}

export interface TmdbRequestOptions {
  language?: string;
  cache?: boolean;
}

type TmdbQueryParams = Record<string, string | number | boolean | undefined>;
type FetchInitWithDispatcher = RequestInit & { dispatcher?: ProxyAgent };

const MAX_CACHE_ENTRIES = 200;
const MIN_REQUEST_INTERVAL_MS = 50;

@Injectable()
export class TmdbClient {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly baseUrl: string;
  private readonly imageBaseUrl: string;
  private readonly token: string;
  private readonly apiKey: string;
  private readonly language: string;
  private readonly fallbackLanguage: string;
  private readonly region: string;
  private readonly cacheTtlMs: number;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly proxyAgent: ProxyAgent | null;
  private lastRequestAt = 0;

  constructor(config: ConfigService) {
    this.baseUrl = (config.get<string>('TMDB_BASE_URL') || 'https://api.themoviedb.org/3').replace(/\/+$/, '');
    this.imageBaseUrl = (config.get<string>('TMDB_IMAGE_BASE_URL') || 'https://image.tmdb.org/t/p').replace(/\/+$/, '');
    this.token = config.get<string>('TMDB_READ_ACCESS_TOKEN')?.trim() ?? '';
    this.apiKey = config.get<string>('TMDB_API_KEY')?.trim() ?? '';
    this.language = config.get<string>('TMDB_LANGUAGE')?.trim() || 'fa-IR';
    this.fallbackLanguage = config.get<string>('TMDB_FALLBACK_LANGUAGE')?.trim() || 'en-US';
    this.region = config.get<string>('TMDB_REGION')?.trim() || 'IR';
    this.cacheTtlMs = Math.max(0, Number(config.get<number>('TMDB_CACHE_TTL_SECONDS') ?? 300)) * 1000;
    this.timeoutMs = Math.max(500, Number(config.get<number>('TMDB_TIMEOUT_MS') ?? 8000));
    this.maxRetries = Math.max(0, Number(config.get<number>('TMDB_MAX_RETRIES') ?? 2));
    const proxyUrl =
      config.get<string>('TMDB_PROXY_URL')?.trim() ||
      config.get<string>('HTTPS_PROXY')?.trim() ||
      config.get<string>('HTTP_PROXY')?.trim() ||
      config.get<string>('ALL_PROXY')?.trim() ||
      '';
    this.proxyAgent = proxyUrl ? new ProxyAgent(proxyUrl) : null;
  }

  get imageBase(): string {
    return this.imageBaseUrl;
  }

  get defaultLanguage(): string {
    return this.language;
  }

  get fallbackLanguageCode(): string {
    return this.fallbackLanguage;
  }

  get defaultRegion(): string {
    return this.region;
  }

  isConfigured(): boolean {
    return Boolean(this.token || this.apiKey);
  }

  async get<T>(path: string, params: TmdbQueryParams = {}, options: TmdbRequestOptions = {}): Promise<T> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException({
        code: 'TMDB_NOT_CONFIGURED',
        message: 'اتصال TMDB پیکربندی نشده است. متغیر TMDB_READ_ACCESS_TOKEN را در محیط بک‌اند تنظیم کنید.',
      });
    }

    const language = options.language ?? this.language;
    const cacheKey = this.buildUrl(path, params, language, false);
    const cacheEnabled = options.cache !== false && this.cacheTtlMs > 0;

    if (cacheEnabled) {
      const hit = this.cache.get(cacheKey);
      if (hit && hit.expiresAt > Date.now()) return hit.value as T;
    }

    const url = this.buildUrl(path, params, language, true);
    const data = await this.fetchWithRetry<T>(url);
    if (cacheEnabled) this.setCache(cacheKey, data);
    return data;
  }

  private buildUrl(path: string, params: TmdbQueryParams, language: string, includeKey: boolean): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);
    url.searchParams.set('language', language);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
    }
    if (includeKey && !this.token && this.apiKey) url.searchParams.set('api_key', this.apiKey);
    return url.toString();
  }

  private setCache(key: string, value: unknown): void {
    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (oldest) this.cache.delete(oldest);
    }
    this.cache.set(key, { value, expiresAt: Date.now() + this.cacheTtlMs });
  }

  private async throttle(): Promise<void> {
    const wait = MIN_REQUEST_INTERVAL_MS - (Date.now() - this.lastRequestAt);
    if (wait > 0) await this.sleep(wait);
    this.lastRequestAt = Date.now();
  }

  private backoff(attempt: number): number {
    return Math.min(2000, 150 * 2 ** attempt);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async fetchWithRetry<T>(url: string): Promise<T> {
    let attempt = 0;
    for (;;) {
      await this.throttle();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const headers: Record<string, string> = { accept: 'application/json' };
        if (this.token) headers.authorization = `Bearer ${this.token}`;
        const init: FetchInitWithDispatcher = { headers, signal: controller.signal };
        if (this.proxyAgent) init.dispatcher = this.proxyAgent;
        const response = await fetch(url, init);

        if (response.ok) return (await response.json()) as T;

        if (response.status === 401) {
          throw new ServiceUnavailableException({
            code: 'TMDB_UNAUTHORIZED',
            message: 'اعتبارنامه TMDB پذیرفته نشد. مقدار TMDB_READ_ACCESS_TOKEN را بررسی کنید.',
          });
        }
        if (response.status === 404) {
          throw new NotFoundException({
            code: 'TMDB_NOT_FOUND',
            message: 'مورد درخواستی در TMDB پیدا نشد.',
          });
        }
        if (response.status === 429) {
          if (attempt >= this.maxRetries) {
            throw new ServiceUnavailableException({
              code: 'TMDB_RATE_LIMITED',
              message: 'محدودیت نرخ درخواست TMDB فعال شد. لطفاً کمی بعد دوباره تلاش کنید.',
            });
          }
          const retryAfterSeconds = Number(response.headers.get('retry-after'));
          const delay =
            Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
              ? Math.min(retryAfterSeconds * 1000, 5000)
              : this.backoff(attempt);
          await this.sleep(delay);
          attempt += 1;
          continue;
        }
        if (response.status >= 500) {
          if (attempt >= this.maxRetries) {
            throw new BadGatewayException({
              code: 'TMDB_UNAVAILABLE',
              message: 'سرویس TMDB موقتاً در دسترس نیست.',
            });
          }
          await this.sleep(this.backoff(attempt));
          attempt += 1;
          continue;
        }
        throw new BadGatewayException({
          code: 'TMDB_UNAVAILABLE',
          message: 'درخواست به TMDB ناموفق بود.',
        });
      } catch (error) {
        if (
          error instanceof ServiceUnavailableException ||
          error instanceof NotFoundException ||
          error instanceof BadGatewayException
        ) {
          throw error;
        }
        if (attempt >= this.maxRetries) {
          throw new BadGatewayException({
            code: 'TMDB_UNAVAILABLE',
            message: 'ارتباط با TMDB برقرار نشد. اتصال شبکه یا زمان انتظار را بررسی کنید.',
          });
        }
        await this.sleep(this.backoff(attempt));
        attempt += 1;
      } finally {
        clearTimeout(timer);
      }
    }
  }
}

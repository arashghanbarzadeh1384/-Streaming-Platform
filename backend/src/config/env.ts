import { z } from 'zod';

const durationPattern = /^\d+(ms|s|m|h|d)$/;

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default('http://localhost:3000'),
  API_URL: z.string().url().default('http://localhost:4000'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default('redis://localhost:56379'),
  JWT_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().default('pardeh-api'),
  JWT_AUDIENCE: z.string().default('pardeh-web'),
  ACCESS_TOKEN_TTL: z.string().regex(durationPattern).default('15m'),
  REFRESH_TOKEN_TTL: z.string().regex(durationPattern).default('30d'),
  REFRESH_TOKEN_ABSOLUTE_TTL: z.string().regex(durationPattern).default('90d'),
  SESSION_ABSOLUTE_TTL: z.string().regex(durationPattern).default('7d'),
  SESSION_IDLE_TTL: z.string().regex(durationPattern).default('1d'),
  STORAGE_DRIVER: z.enum(['s3', 'local']).default('s3'),
  S3_ENDPOINT: z.string().url().default('http://localhost:59000'),
  S3_REGION: z.string().default('us-east-1'),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_PUBLIC_BUCKET: z.string().min(1),
  S3_PRIVATE_BUCKET: z.string().min(1),
  S3_PUBLIC_URL: z.string().url(),
  STORAGE_SIGNING_KEY: z.string().min(32),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(51025),
  SMTP_FROM: z.string().default('Pardeh <hello@pardeh.example>'),
  PAYMENT_WEBHOOK_SECRET: z.string().min(16),
  FFMPEG_PATH: z.string().default('ffmpeg'),
  FFPROBE_PATH: z.string().default('ffprobe'),
  ADMIN_BOOTSTRAP_EMAIL: z.string().email().optional(),
  ADMIN_BOOTSTRAP_PASSWORD: z.string().min(12).optional(),
  SEED_DEMO_PASSWORD: z.string().min(8).default('Pardeh@1234'),
  TMDB_READ_ACCESS_TOKEN: z.string().optional(),
  TMDB_API_KEY: z.string().optional(),
  TMDB_BASE_URL: z.string().url().default('https://api.themoviedb.org/3'),
  TMDB_IMAGE_BASE_URL: z.string().url().default('https://image.tmdb.org/t/p'),
  TMDB_LANGUAGE: z.string().default('fa-IR'),
  TMDB_FALLBACK_LANGUAGE: z.string().default('en-US'),
  TMDB_REGION: z.string().default('IR'),
  TMDB_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).max(86_400).default(300),
  TMDB_TIMEOUT_MS: z.coerce.number().int().min(500).max(60_000).default(8000),
  TMDB_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  TMDB_PROXY_URL: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): AppEnv {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}

import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';

const runE2E = process.env.RUN_E2E === 'true';
const ADMIN_EMAIL = process.env.ADMIN_BOOTSTRAP_EMAIL ?? 'admin@pardeh.example';
const ADMIN_PASSWORD = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? 'Pardeh@1234!';
const MEMBER_EMAIL = 'armin@pardeh.example';
const MEMBER_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Pardeh@1234';

function csrfFrom(response: request.Response): string {
  const raw = response.headers['set-cookie'];
  const cookies = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const match = cookies.find((cookie) => cookie.startsWith('pardeh_csrf='));
  return match?.split(';')[0]?.split('=')[1] ?? '';
}

(runE2E ? describe : describe.skip)('Pardeh API (e2e)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    await app.init();
    server = app.getHttpServer();
  }, 60_000);

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.user.deleteMany({ where: { email: { startsWith: 'e2e-' } } });
    await app.close();
  });

  describe('public surface', () => {
    it('GET /api/v1 returns API metadata', async () => {
      const response = await request(server).get('/api/v1').expect(200);
      expect(response.body).toMatchObject({
        success: true,
        data: { name: 'Pardeh OTT API', status: 'ok' },
      });
    });

    it('GET /api/v1/health reports dependency status', async () => {
      const response = await request(server).get('/api/v1/health').expect(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('ok');
    });

    it('serves the homepage catalog with hero and sections', async () => {
      const response = await request(server).get('/api/v1/catalog/home').expect(200);
      expect(response.body.data.hero).toBeTruthy();
      expect(Array.isArray(response.body.data.sections)).toBe(true);
      expect(response.body.data.sections.length).toBeGreaterThan(0);
    });

    it('lists paginated titles and supports search', async () => {
      const list = await request(server).get('/api/v1/titles?page=1&pageSize=5').expect(200);
      expect(list.body.data.meta.total).toBeGreaterThanOrEqual(30);
      expect(list.body.data.items).toHaveLength(5);

      const search = await request(server).get('/api/v1/search?q=%D8%AA%D9%87%D8%B1%D8%A7%D9%86').expect(200);
      expect(search.body.success).toBe(true);
    });
  });

  describe('authentication lifecycle', () => {
    it('registers, authenticates and logs out a session', async () => {
      const agent = request.agent(server);
      const email = `e2e-${Date.now()}@example.com`;

      const register = await agent
        .post('/api/v1/auth/register')
        .send({ name: 'E2E User', email, password: 'Pardeh@1234' })
        .expect(201);
      expect(register.body.data.email).toBe(email);
      const csrf = csrfFrom(register);

      const me = await agent.get('/api/v1/auth/me').expect(200);
      expect(me.body.data.email).toBe(email);

      const refreshed = await agent
        .post('/api/v1/auth/refresh')
        .set('x-csrf-token', csrf)
        .expect(201);
      expect(refreshed.body.data.refreshed).toBe(true);
      const refreshedCsrf = csrfFrom(refreshed);

      const logout = await agent
        .post('/api/v1/auth/logout')
        .set('x-csrf-token', refreshedCsrf)
        .expect(201);
      expect(logout.body.data.loggedOut).toBe(true);
    });

    it('rejects cookie-authenticated mutations without a CSRF token', async () => {
      const agent = request.agent(server);
      await agent
        .post('/api/v1/auth/login')
        .send({ email: MEMBER_EMAIL, password: MEMBER_PASSWORD })
        .expect(201);

      await agent.post('/api/v1/auth/logout').expect(403);
    });

    it('rejects invalid credentials with a generic error', async () => {
      const response = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: MEMBER_EMAIL, password: 'wrong-password' })
        .expect(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('authorization', () => {
    it('blocks members from admin endpoints', async () => {
      const agent = request.agent(server);
      await agent
        .post('/api/v1/auth/login')
        .send({ email: MEMBER_EMAIL, password: MEMBER_PASSWORD })
        .expect(201);
      await agent.get('/api/v1/admin/titles').expect(403);
    });
  });

  describe('admin content management', () => {
    it('creates, publishes, duplicates and deletes a title', async () => {
      const agent = request.agent(server);
      const login = await agent
        .post('/api/v1/auth/login')
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
        .expect(201);
      const csrf = csrfFrom(login);
      const suffix = Date.now();

      const created = await agent
        .post('/api/v1/admin/titles')
        .set('x-csrf-token', csrf)
        .send({
          title: `عنوان تست ${suffix}`,
          originalTitle: `E2E Test Title ${suffix}`,
          slug: `e2e-test-${suffix}`,
          description: 'توضیحی طولانی برای تست ایجاد عنوان جدید در پنل مدیریت.',
          shortDescription: 'تست E2E',
          poster: '/images/posters/poster-01.svg',
          backdrop: '/images/backdrops/backdrop-01.svg',
          releaseYear: 2026,
          runtime: 100,
          genres: ['g-action'],
          categories: ['cat-originals'],
          status: 'draft',
        })
        .expect(201);
      const id = created.body.data.id as string;
      expect(id).toBeTruthy();

      const published = await agent
        .post(`/api/v1/admin/titles/${id}/publish`)
        .set('x-csrf-token', csrf)
        .expect(201);
      expect(published.body.success).toBe(true);

      const duplicated = await agent
        .post(`/api/v1/admin/titles/${id}/duplicate`)
        .set('x-csrf-token', csrf)
        .expect(201);
      const duplicateId = duplicated.body.data.id as string;

      await agent
        .delete(`/api/v1/admin/titles/${id}`)
        .set('x-csrf-token', csrf)
        .expect(200);
      await agent
        .delete(`/api/v1/admin/titles/${duplicateId}`)
        .set('x-csrf-token', csrf)
        .expect(200);
    });
  });

  describe('member experience', () => {
    it('manages the watchlist for a profile', async () => {
      const agent = request.agent(server);
      const login = await agent
        .post('/api/v1/auth/login')
        .send({ email: MEMBER_EMAIL, password: MEMBER_PASSWORD })
        .expect(201);
      const csrf = csrfFrom(login);
      const profileId = login.body.data.profiles[0].id as string;

      await agent
        .post('/api/v1/watchlist/add')
        .set('x-csrf-token', csrf)
        .send({ profileId, titleId: 't-02' })
        .expect(201);

      const list = await agent
        .get(`/api/v1/watchlist?profileId=${profileId}`)
        .expect(200);
      expect(
        list.body.data.some((item: { title: { id: string } }) => item.title.id === 't-02'),
      ).toBe(true);

      await agent
        .delete(`/api/v1/watchlist/t-02?profileId=${profileId}`)
        .set('x-csrf-token', csrf)
        .expect(200);
    });

    it('runs a mock subscription purchase idempotently', async () => {
      const agent = request.agent(server);
      const login = await agent
        .post('/api/v1/auth/login')
        .send({ email: MEMBER_EMAIL, password: MEMBER_PASSWORD })
        .expect(201);
      const csrf = csrfFrom(login);

      const plans = await request(server).get('/api/v1/plans').expect(200);
      const plan = plans.body.data.find((item: { slug: string }) => item.slug === 'premium');
      expect(plan).toBeTruthy();

      const key = `e2e-${Date.now()}`;
      const first = await agent
        .post('/api/v1/subscriptions/checkout')
        .set('x-csrf-token', csrf)
        .send({ planId: plan.id, idempotencyKey: key })
        .expect(201);
      const second = await agent
        .post('/api/v1/subscriptions/checkout')
        .set('x-csrf-token', csrf)
        .send({ planId: plan.id, idempotencyKey: key })
        .expect(201);
      expect(second.body.data.transactionId).toBe(first.body.data.transactionId);

      const confirm = await agent
        .post('/api/v1/payments/mock/confirm')
        .set('x-csrf-token', csrf)
        .send({
          transactionId: first.body.data.transactionId,
          providerTransactionId: first.body.data.providerTransactionId,
          providerToken: first.body.data.providerToken,
          outcome: 'success',
        })
        .expect(201);
      expect(confirm.body.data.processed).toBe(true);

      const repeat = await agent
        .post('/api/v1/payments/mock/confirm')
        .set('x-csrf-token', csrf)
        .send({
          transactionId: first.body.data.transactionId,
          providerTransactionId: first.body.data.providerTransactionId,
          providerToken: first.body.data.providerToken,
          outcome: 'success',
        })
        .expect(201);
      expect(repeat.body.data.idempotent).toBe(true);
    });

    it('authorizes playback and records progress', async () => {
      const agent = request.agent(server);
      const login = await agent
        .post('/api/v1/auth/login')
        .send({ email: MEMBER_EMAIL, password: MEMBER_PASSWORD })
        .expect(201);
      const csrf = csrfFrom(login);
      const profileId = login.body.data.profiles[0].id as string;

      const start = await agent
        .post('/api/v1/playback/start')
        .set('x-csrf-token', csrf)
        .send({ profileId, titleId: 't-01' })
        .expect(201);
      expect(start.body.data.sessionId).toBeTruthy();
      expect(start.body.data.isDemoAsset).toBe(true);

      const sessionId = start.body.data.sessionId as string;
      await agent
        .patch(`/api/v1/playback/${sessionId}/progress`)
        .set('x-csrf-token', csrf)
        .send({ positionSeconds: 60, durationSeconds: 7440 })
        .expect(200);

      const end = await agent
        .post(`/api/v1/playback/${sessionId}/end`)
        .set('x-csrf-token', csrf)
        .expect(201);
      expect(end.body.data.ended).toBe(true);
    });
  });
});

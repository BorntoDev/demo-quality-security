// Security regression — input validation and information disclosure (SEC-INPUT-*, SEC-INFO-*).
// Conventions: test/security/README.md
// Expected behaviour comes from the real code: global ValidationPipe (whitelist +
// forbidNonWhitelisted -> 400), ParseIdPipe (400), 50kb JSON body limit, request.mapper.ts
// (explicit response mapping), AllExceptionsFilter (single error format) and Helmet.
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ACCOUNTS,
  bearer,
  createRequestAs,
  ERROR_BODY_KEYS,
  loginAs,
  type RequestBody,
  startApp,
  type TestApp,
} from './support.js';

describe('Security regression: input validation and information disclosure', () => {
  let t: TestApp;
  let user: string;

  beforeAll(async () => {
    t = await startApp();
    user = await loginAs(t.server, ACCOUNTS.user);
  });

  afterAll(async () => {
    await t.app.close();
  });

  describe('[SEC-INPUT-01] mass assignment is rejected (400)', () => {
    it('cannot create a request that is already APPROVED or owned by someone else', async () => {
      const response = await request(t.server)
        .post('/api/requests')
        .set(bearer(user))
        .send({ title: 'Mass assignment', description: 'x', status: 'APPROVED', createdById: 1 })
        .expect(400);

      expect(response.body).toMatchObject({
        message: 'Validation failed',
        errors: {
          status: 'property status should not exist',
          createdById: 'property createdById should not exist',
        },
      });
    });
  });

  describe('[SEC-INPUT-02] invalid input is rejected before it reaches the database (400)', () => {
    it.each(['abc', '0', '-1', '1.5', '2147483648'])('rejects the route id %s', async (id) => {
      const response = await request(t.server)
        .get(`/api/requests/${id}`)
        .set(bearer(user))
        .expect(400);
      expect(response.body).toMatchObject({ message: 'Id must be a positive integer' });
    });

    it('rejects an over-long title and an oversized page', async () => {
      await request(t.server)
        .post('/api/requests')
        .set(bearer(user))
        .send({ title: 'x'.repeat(151), description: 'Too long title' })
        .expect(400);
      await request(t.server).get('/api/requests?pageSize=1000').set(bearer(user)).expect(400);
    });

    it('rejects a JSON body larger than 50kb (413)', async () => {
      await request(t.server)
        .post('/api/requests')
        .set(bearer(user))
        .send({ title: 'Big body', description: 'x'.repeat(60 * 1024) })
        .expect(413);
    });

    it("treats SQL in the search box as plain text (no error, no other users' data)", async () => {
      const response = await request(t.server)
        .get('/api/requests')
        .query({ search: "' OR 1=1 --", pageSize: 100 })
        .set(bearer(user))
        .expect(200);
      expect((response.body as { data: RequestBody[] }).data).toEqual([]);
    });
  });

  describe('[SEC-INFO-01] responses never leak secrets or internals', () => {
    it('never returns password hashes (login, profile, request owner)', async () => {
      const login = await request(t.server)
        .post('/api/auth/login')
        .send({ email: ACCOUNTS.user, password: process.env.SEED_DEMO_PASSWORD ?? 'Password123!' })
        .expect(200);
      const me = await request(t.server).get('/api/auth/me').set(bearer(user)).expect(200);
      const created = await createRequestAs(t.server, user, 'SEC-INFO-01 no hash');

      for (const body of [login.body, me.body, created]) {
        expect(JSON.stringify(body)).not.toMatch(/password|\$2[aby]\$/i);
      }
    });

    it('error bodies use the single error format — no stack trace, no SQL', async () => {
      const response = await request(t.server)
        .get('/api/requests/2147483647')
        .set(bearer(user))
        .expect(404);
      expect(Object.keys(response.body as object).sort()).toEqual(ERROR_BODY_KEYS);
      expect(JSON.stringify(response.body)).not.toMatch(/stack|prisma|select |at .*\.js/i);
    });

    it('sends the Helmet security headers', async () => {
      const response = await request(t.server).get('/api/health').expect(200);
      expect(response.headers).toMatchObject({
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN',
      });
      expect(response.headers['x-powered-by']).toBeUndefined();
    });
  });
});

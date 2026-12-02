// Baseline integration test: boots the real application (guards, pipes, filters, database).
// Requires PostgreSQL + seed data:  docker compose up -d postgres && npm run db:seed
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Password123!';

describe('API smoke (e2e)', () => {
  let app: NestExpressApplication;
  let server: App;

  async function login(email: string): Promise<string> {
    const response = await request(server)
      .post('/api/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    return (response.body as { accessToken: string }).accessToken;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health reports the database as up', async () => {
    const response = await request(server).get('/api/health').expect(200);
    expect(response.body).toMatchObject({ status: 'ok', database: 'up' });
  });

  it('rejects requests without a token', async () => {
    const response = await request(server).get('/api/requests').expect(401);
    expect(response.body).toMatchObject({ statusCode: 401, message: 'Authentication required' });
  });

  it('returns field errors when the title is only whitespace', async () => {
    const token = await login('user@example.com');
    const response = await request(server)
      .post('/api/requests')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '   ', description: 'Something' })
      .expect(400);
    expect((response.body as { errors: unknown }).errors).toEqual({ title: 'Title is required' });
  });

  it('does not let a user approve a request', async () => {
    const token = await login('user@example.com');
    await request(server)
      .post('/api/requests/1/approve')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });
});

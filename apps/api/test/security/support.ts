// Shared helpers for the security regression suite (test/security/*.e2e-spec.ts).
// Boots the real application — the same guards, pipes and exception filter as production
// (configureApp) — against the database in DATABASE_URL. Needs migrations + `npm run db:seed`.
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';

export const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Password123!';

/** Demo accounts created by prisma/seed.ts (local / CI databases only). */
export const ACCOUNTS = {
  admin: 'admin@example.com',
  user: 'user@example.com',
  otherUser: 'user2@example.com',
} as const;

export interface TestApp {
  app: NestExpressApplication;
  server: App;
}

export async function startApp(): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return { app, server: app.getHttpServer() };
}

export async function loginAs(server: App, email: string): Promise<string> {
  const response = await request(server)
    .post('/api/auth/login')
    .send({ email, password: DEMO_PASSWORD })
    .expect(200);
  return (response.body as { accessToken: string }).accessToken;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export interface RequestBody {
  id: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdBy: { id: number; email: string };
}

/** Each test creates its own request, so tests never depend on (or change) seed rows. */
export async function createRequestAs(
  server: App,
  token: string,
  title: string,
): Promise<RequestBody> {
  const response = await request(server)
    .post('/api/requests')
    .set(bearer(token))
    .send({ title, description: 'Created by the security regression suite' })
    .expect(201);
  return response.body as RequestBody;
}

/** The single error format of AllExceptionsFilter — nothing else may appear (no stack, no SQL). */
export const ERROR_BODY_KEYS = ['error', 'message', 'path', 'requestId', 'statusCode', 'timestamp'];

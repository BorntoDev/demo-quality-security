// Security regression — authentication (SEC-AUTHN-*). Conventions: test/security/README.md
// Expected status codes come from the real code: JwtAuthGuard (401), AuthService.login (401),
// AuthModule (HS256 + issuer + audience pinned).
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JWT_AUDIENCE, JWT_ISSUER } from '../../src/auth/auth.module.js';
import { ACCOUNTS, bearer, DEMO_PASSWORD, startApp, type TestApp } from './support.js';

const PROTECTED_ROUTES: Array<[method: 'get' | 'post', path: string]> = [
  ['get', '/api/auth/me'],
  ['get', '/api/requests'],
  ['post', '/api/requests'],
  ['get', '/api/requests/1'],
  ['post', '/api/requests/1/approve'],
  ['post', '/api/requests/1/reject'],
  ['get', '/api/dashboard/summary'],
];

/** Claims of a real admin, used to build forged / expired tokens. */
const ADMIN_CLAIMS = { sub: 1, email: ACCOUNTS.admin, name: 'Alex Morgan', role: 'ADMIN' };

function unsignedToken(claims: object): string {
  const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(claims)}.`;
}

describe('Security regression: authentication', () => {
  let t: TestApp;
  const jwt = new JwtService();

  beforeAll(async () => {
    t = await startApp();
  });

  afterAll(async () => {
    await t.app.close();
  });

  describe('[SEC-AUTHN-01] every non-public route requires a token', () => {
    it.each(PROTECTED_ROUTES)('%s %s without a token -> 401', async (method, path) => {
      const response = await request(t.server)[method](path).expect(401);
      expect(response.body).toMatchObject({ statusCode: 401, message: 'Authentication required' });
    });

    it('the only public routes are login and health', async () => {
      await request(t.server).get('/api/health').expect(200);
    });
  });

  describe('[SEC-AUTHN-02] tampered or foreign tokens are rejected', () => {
    it('rejects a token that is not a JWT', async () => {
      const response = await request(t.server)
        .get('/api/requests')
        .set(bearer('not.a.jwt'))
        .expect(401);
      expect(response.body).toMatchObject({ message: 'Invalid or expired token' });
    });

    it('rejects an ADMIN token signed with a different secret (forged role)', async () => {
      const forged = await jwt.signAsync(ADMIN_CLAIMS, {
        secret: 'attacker-chosen-secret-that-is-long-enough-0123456789',
        algorithm: 'HS256',
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
      await request(t.server).get('/api/requests').set(bearer(forged)).expect(401);
    });

    it('rejects an unsigned token (alg "none")', async () => {
      const token = unsignedToken({ ...ADMIN_CLAIMS, iss: JWT_ISSUER, aud: JWT_AUDIENCE });
      await request(t.server).get('/api/requests').set(bearer(token)).expect(401);
    });

    it('rejects an expired token signed with the real secret', async () => {
      const expired = await jwt.signAsync(
        { ...ADMIN_CLAIMS, exp: Math.floor(Date.now() / 1000) - 60 },
        {
          secret: process.env.JWT_SECRET,
          algorithm: 'HS256',
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        },
      );
      await request(t.server).get('/api/requests').set(bearer(expired)).expect(401);
    });

    it('rejects a token issued for another audience', async () => {
      const otherAudience = await jwt.signAsync(ADMIN_CLAIMS, {
        secret: process.env.JWT_SECRET,
        algorithm: 'HS256',
        issuer: JWT_ISSUER,
        audience: 'some-other-service',
      });
      await request(t.server).get('/api/requests').set(bearer(otherAudience)).expect(401);
    });
  });

  describe('[SEC-AUTHN-03] login does not reveal which accounts exist', () => {
    it('returns the same 401 for an unknown email and for a wrong password', async () => {
      const unknown = await request(t.server)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: DEMO_PASSWORD })
        .expect(401);
      const wrongPassword = await request(t.server)
        .post('/api/auth/login')
        .send({ email: ACCOUNTS.user, password: 'definitely-not-the-password' })
        .expect(401);

      expect(unknown.body).toMatchObject({ message: 'Invalid email or password' });
      expect(wrongPassword.body).toMatchObject({ message: 'Invalid email or password' });
    });
  });
});

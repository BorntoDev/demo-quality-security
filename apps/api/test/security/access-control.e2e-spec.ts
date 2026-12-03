// Security regression — authorization and workflow integrity (SEC-AUTHZ-*, SEC-WF-*).
// Conventions: test/security/README.md
// Expected status codes come from the real code, not from assumptions:
//   RolesGuard                         -> 403 when the role is wrong (runs before the service)
//   RequestsService.findVisibleRequest -> 404 for another user's request (same as "does not exist")
//   decideReview + applyReview         -> 409 when the request is no longer PENDING
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { RequestsRepository } from '../../src/requests/requests.repository.js';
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

describe('Security regression: access control', () => {
  let t: TestApp;
  let admin: string;
  let user: string;
  let otherUser: string;

  beforeAll(async () => {
    t = await startApp();
    admin = await loginAs(t.server, ACCOUNTS.admin);
    user = await loginAs(t.server, ACCOUNTS.user);
    otherUser = await loginAs(t.server, ACCOUNTS.otherUser);
  });

  afterAll(async () => {
    await t.app.close();
  });

  const statusOf = async (id: number): Promise<string> => {
    const response = await request(t.server)
      .get(`/api/requests/${id}`)
      .set(bearer(admin))
      .expect(200);
    return (response.body as RequestBody).status;
  };

  describe('[SEC-AUTHZ-01] only ADMIN can review (403 Forbidden)', () => {
    it('a USER cannot approve or reject — not even their own request', async () => {
      const own = await createRequestAs(t.server, user, 'SEC-AUTHZ-01 own request');

      const approve = await request(t.server)
        .post(`/api/requests/${own.id}/approve`)
        .set(bearer(user))
        .expect(403);
      await request(t.server)
        .post(`/api/requests/${own.id}/reject`)
        .set(bearer(user))
        .send({ reason: 'Trying to reject my own request' })
        .expect(403);

      expect(approve.body).toMatchObject({
        statusCode: 403,
        message: 'You do not have permission to perform this action',
      });
      expect(await statusOf(own.id)).toBe('PENDING');
    });

    it('an ADMIN cannot submit requests', async () => {
      await request(t.server)
        .post('/api/requests')
        .set(bearer(admin))
        .send({ title: 'Admin request', description: 'Admins review, they do not submit' })
        .expect(403);
    });
  });

  // CASE 4 — Security regression (training/module-07/4_case_security_regression_test.md)
  describe("[SEC-AUTHZ-02] a user cannot read another user's request (IDOR -> 404, not 403)", () => {
    it('answers exactly like a request that does not exist', async () => {
      const victims = await createRequestAs(t.server, user, 'SEC-AUTHZ-02 private request');

      const hidden = await request(t.server)
        .get(`/api/requests/${victims.id}`)
        .set(bearer(otherUser))
        // 👉 ลองทำ (Case 4): เปลี่ยนเป็น .expect(403) แล้วรัน → Fail: API ตอบ 404 (ตรวจจาก source ก่อนเขียน test)
        .expect(404);
      const missing = await request(t.server)
        .get('/api/requests/2147483647')
        .set(bearer(otherUser))
        .expect(404);

      expect(hidden.body).toMatchObject({ statusCode: 404, error: 'Not Found' });
      expect(Object.keys(hidden.body as object).sort()).toEqual(ERROR_BODY_KEYS);
      expect(Object.keys(missing.body as object).sort()).toEqual(ERROR_BODY_KEYS);
      expect(JSON.stringify(hidden.body)).not.toContain('SEC-AUTHZ-02 private request');
    });

    it("the list endpoint only returns the caller's own requests", async () => {
      const response = await request(t.server)
        .get('/api/requests?pageSize=100')
        .set(bearer(otherUser))
        .expect(200);
      const owners = (response.body as { data: RequestBody[] }).data.map((r) => r.createdBy.email);

      expect(owners.length).toBeGreaterThan(0);
      expect(new Set(owners)).toEqual(new Set([ACCOUNTS.otherUser]));
    });
  });

  describe('[SEC-WF-01] a reviewed request cannot be reviewed again (409 Conflict)', () => {
    it('approve -> approve again and approve -> reject both return 409 and change nothing', async () => {
      const created = await createRequestAs(t.server, user, 'SEC-WF-01 review once');
      await request(t.server)
        .post(`/api/requests/${created.id}/approve`)
        .set(bearer(admin))
        .expect(200);

      const again = await request(t.server)
        .post(`/api/requests/${created.id}/approve`)
        .set(bearer(admin))
        .expect(409);
      await request(t.server)
        .post(`/api/requests/${created.id}/reject`)
        .set(bearer(admin))
        .send({ reason: 'Changed my mind' })
        .expect(409);

      expect(again.body).toMatchObject({
        statusCode: 409,
        message: 'This request has already been approved and cannot be reviewed again',
      });
      expect(await statusOf(created.id)).toBe('APPROVED');
    });

    it('concurrent approvals of the same request: exactly one wins', async () => {
      // Race tests are probabilistic: 5 parallel calls make a missing
      // "UPDATE ... WHERE status = 'PENDING'" guard show up far more reliably than 2.
      const created = await createRequestAs(t.server, user, 'SEC-WF-01 race');
      const approve = () =>
        request(t.server).post(`/api/requests/${created.id}/approve`).set(bearer(admin));

      const responses = await Promise.all(Array.from({ length: 5 }, approve));
      const statuses = responses.map((r) => r.status).sort();

      expect(statuses).toEqual([200, 409, 409, 409, 409]);
    });

    it('the database update itself refuses a second review (deterministic guard check)', async () => {
      const created = await createRequestAs(t.server, user, 'SEC-WF-01 conditional update');
      const repository = t.app.get(RequestsRepository);
      const changes = {
        status: 'APPROVED' as const,
        reviewedById: 1,
        reviewedAt: new Date(),
        rejectionReason: null,
      };

      expect(await repository.applyReview(created.id, changes)).not.toBeNull();
      expect(
        await repository.applyReview(created.id, { ...changes, status: 'REJECTED' }),
      ).toBeNull();
      expect(await statusOf(created.id)).toBe('APPROVED');
    });
  });
});

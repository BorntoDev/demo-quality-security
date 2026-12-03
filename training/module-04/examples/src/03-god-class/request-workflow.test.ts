// Behaviour tests through the public RequestWorkflow contract only.
// They never look at private fields or at which class does the work, so splitting the
// God Class into five small units did not require changing a single test (Module 3:
// "Test Behavior, Not Implementation Detail").
import { beforeEach, describe, expect, it } from 'vitest';
import { createRequestWorkflow as after } from './after';
import { createRequestWorkflow as before } from './before';
import type { RequestWorkflow, User } from './types';

const ADMIN: User = { id: 1, name: 'Ada Admin', email: 'admin@example.com', role: 'ADMIN' };
const USER: User = { id: 2, name: 'Uma Patel', email: 'user@example.com', role: 'USER' };
const USER2: User = { id: 3, name: 'Sam Lee', email: 'user2@example.com', role: 'USER' };
const NOW = new Date('2026-12-03T09:00:00.000Z');

describe.each([
  ['before (God Class)', before],
  ['after (split by responsibility)', after],
])('request workflow — %s', (_version, createRequestWorkflow) => {
  let workflow: RequestWorkflow;

  beforeEach(() => {
    workflow = createRequestWorkflow([ADMIN, USER, USER2], () => NOW);
  });

  function submitLaptop(userId = USER.id) {
    const result = workflow.submit(userId, '  New laptop  ', 'Needed for the Docker stack');
    if (!result.ok) throw new Error(result.error);
    return result.value;
  }

  it('lets a user submit a trimmed, pending request and e-mails the admins', () => {
    const request = submitLaptop();

    expect(request).toMatchObject({ code: 'REQ-0001', title: 'New laptop', status: 'PENDING' });
    expect(workflow.sentEmails()).toEqual([
      { to: 'admin@example.com', subject: 'New request REQ-0001: New laptop' },
    ]);
  });

  it.each([
    ['   ', 'Something', 'Title is required'],
    ['x'.repeat(151), 'Something', 'Title must be at most 150 characters'],
    ['Laptop', '', 'Description is required'],
    ['Laptop', 'x'.repeat(2001), 'Description must be at most 2000 characters'],
  ])('rejects invalid input (%#) without storing or e-mailing anything', (title, description, error) => {
    expect(workflow.submit(USER.id, title, description)).toEqual({ ok: false, error });
    expect(workflow.list(ADMIN.id)).toEqual([]);
    expect(workflow.sentEmails()).toEqual([]);
  });

  it('does not let an admin submit a request', () => {
    expect(workflow.submit(ADMIN.id, 'Laptop', 'Needed')).toEqual({
      ok: false,
      error: 'Only users can submit requests',
    });
  });

  it('approves a pending request once and e-mails the requester', () => {
    submitLaptop();

    expect(workflow.approve(ADMIN.id, 1)).toMatchObject({ ok: true, value: { status: 'APPROVED' } });
    expect(workflow.approve(ADMIN.id, 1)).toEqual({ ok: false, error: 'This request has already been approved' });
    expect(workflow.sentEmails().at(-1)).toEqual({ to: 'user@example.com', subject: 'REQ-0001 was approved' });
  });

  it('requires a rejection reason and stores it trimmed', () => {
    submitLaptop();

    expect(workflow.reject(ADMIN.id, 1, '   ')).toEqual({ ok: false, error: 'Rejection reason is required' });
    expect(workflow.reject(ADMIN.id, 1, '  Budget is used up  ')).toMatchObject({
      ok: true,
      value: { status: 'REJECTED', rejectionReason: 'Budget is used up' },
    });
  });

  it('checks permission before anything else when reviewing', () => {
    submitLaptop();

    expect(workflow.approve(USER.id, 1)).toEqual({ ok: false, error: 'Only admins can review requests' });
    expect(workflow.reject(USER.id, 99, '')).toEqual({ ok: false, error: 'Only admins can review requests' });
    expect(workflow.reject(ADMIN.id, 99, '')).toEqual({ ok: false, error: 'Request not found' });
  });

  it('shows users only their own requests, and admins everything', () => {
    submitLaptop(USER.id);
    submitLaptop(USER2.id);
    workflow.approve(ADMIN.id, 2);

    expect(workflow.list(USER.id).map((r) => r.code)).toEqual(['REQ-0001']);
    expect(workflow.list(ADMIN.id).map((r) => r.code)).toEqual(['REQ-0001', 'REQ-0002']);
    expect(workflow.dashboard(USER2.id)).toEqual({ total: 1, pending: 0, approved: 1, rejected: 0 });
    expect(workflow.dashboard(ADMIN.id)).toEqual({ total: 2, pending: 1, approved: 1, rejected: 0 });
  });
});

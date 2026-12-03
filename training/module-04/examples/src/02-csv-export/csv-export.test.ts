// Behaviour tests for both exports — the CSV text a user downloads is the contract.
import { describe, expect, it } from 'vitest';
import * as after from './after';
import * as before from './before';
import type { ExportRequest } from './types';

const laptop: ExportRequest = {
  id: 7,
  title: 'New laptop',
  status: 'PENDING',
  createdAt: new Date('2026-12-01T09:30:00.000Z'),
  createdBy: { name: 'Uma Patel', email: 'user@example.com' },
  rejectionReason: null,
};

const chair: ExportRequest = {
  id: 12,
  title: 'Chair, ergonomic "Pro" model',
  status: 'REJECTED',
  createdAt: new Date('2026-11-25T16:00:00.000Z'),
  createdBy: { name: 'Lee, Sam', email: 'user2@example.com' },
  rejectionReason: 'Use the facilities form.\nNot this system.',
};

describe.each([
  ['before', before],
  ['after', after],
])('CSV export — %s', (_version, csv) => {
  it('exports only the header row when there are no requests', () => {
    expect(csv.exportMyRequestsCsv([])).toBe('Code,Title,Status,Created at,Rejection reason\n');
  });

  it('exports a simple row without quotes', () => {
    expect(csv.exportMyRequestsCsv([laptop])).toBe(
      'Code,Title,Status,Created at,Rejection reason\n' + 'REQ-0007,New laptop,PENDING,2026-12-01,\n',
    );
  });

  it('quotes fields that contain commas, quotes or line breaks', () => {
    const lines = csv.exportMyRequestsCsv([chair]);

    expect(lines).toContain('REQ-0012,"Chair, ergonomic ""Pro"" model",REJECTED,2026-11-25,');
    expect(lines).toContain('"Use the facilities form.\nNot this system."\n');
  });

  it('adds the requester column for the admin export', () => {
    expect(csv.exportAllRequestsCsv([laptop, chair])).toBe(
      'Code,Title,Status,Created at,Requested by,Rejection reason\n' +
        'REQ-0007,New laptop,PENDING,2026-12-01,Uma Patel <user@example.com>,\n' +
        'REQ-0012,"Chair, ergonomic ""Pro"" model",REJECTED,2026-11-25,"Lee, Sam <user2@example.com>",' +
        '"Use the facilities form.\nNot this system."\n',
    );
  });
});

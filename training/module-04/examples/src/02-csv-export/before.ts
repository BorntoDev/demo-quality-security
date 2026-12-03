// BEFORE — two exports written by copy & paste.
// Smell: Duplicated Code. A fix in one copy (for example, also escaping "\r" or
// formula characters) has to be remembered in every other copy.
import type { ExportRequest } from './types';

/** "My requests" export for a USER. */
export function exportMyRequestsCsv(requests: ExportRequest[]): string {
  let csv = 'Code,Title,Status,Created at,Rejection reason\n';
  for (const r of requests) {
    let title = r.title;
    if (title.includes(',') || title.includes('"') || title.includes('\n')) {
      title = '"' + title.replace(/"/g, '""') + '"';
    }
    let reason = r.rejectionReason ?? '';
    if (reason.includes(',') || reason.includes('"') || reason.includes('\n')) {
      reason = '"' + reason.replace(/"/g, '""') + '"';
    }
    const created = r.createdAt.toISOString().slice(0, 10);
    const code = 'REQ-' + String(r.id).padStart(4, '0');
    csv += code + ',' + title + ',' + r.status + ',' + created + ',' + reason + '\n';
  }
  return csv;
}

/** "All requests" export for an ADMIN — the same as above plus the requester. */
export function exportAllRequestsCsv(requests: ExportRequest[]): string {
  let csv = 'Code,Title,Status,Created at,Requested by,Rejection reason\n';
  for (const r of requests) {
    let title = r.title;
    if (title.includes(',') || title.includes('"') || title.includes('\n')) {
      title = '"' + title.replace(/"/g, '""') + '"';
    }
    let requester = r.createdBy.name + ' <' + r.createdBy.email + '>';
    if (requester.includes(',') || requester.includes('"') || requester.includes('\n')) {
      requester = '"' + requester.replace(/"/g, '""') + '"';
    }
    let reason = r.rejectionReason ?? '';
    if (reason.includes(',') || reason.includes('"') || reason.includes('\n')) {
      reason = '"' + reason.replace(/"/g, '""') + '"';
    }
    const created = r.createdAt.toISOString().slice(0, 10);
    const code = 'REQ-' + String(r.id).padStart(4, '0');
    csv += code + ',' + title + ',' + r.status + ',' + created + ',' + requester + ',' + reason + '\n';
  }
  return csv;
}

// AFTER — DRY: each column is described once, escaping lives in one function,
// and both exports are just a different list of columns.
import type { ExportRequest } from './types';

interface Column {
  header: string;
  value: (request: ExportRequest) => string;
}

const CODE: Column = { header: 'Code', value: (r) => `REQ-${String(r.id).padStart(4, '0')}` };
const TITLE: Column = { header: 'Title', value: (r) => r.title };
const STATUS: Column = { header: 'Status', value: (r) => r.status };
const CREATED_AT: Column = { header: 'Created at', value: (r) => r.createdAt.toISOString().slice(0, 10) };
const REQUESTED_BY: Column = {
  header: 'Requested by',
  value: (r) => `${r.createdBy.name} <${r.createdBy.email}>`,
};
const REJECTION_REASON: Column = { header: 'Rejection reason', value: (r) => r.rejectionReason ?? '' };

const MY_REQUEST_COLUMNS = [CODE, TITLE, STATUS, CREATED_AT, REJECTION_REASON];
const ALL_REQUEST_COLUMNS = [CODE, TITLE, STATUS, CREATED_AT, REQUESTED_BY, REJECTION_REASON];

/** Quotes a field that contains a comma, a quote or a line break (RFC 4180). */
export function escapeCsvField(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

function toCsv(requests: ExportRequest[], columns: Column[]): string {
  const header = columns.map((column) => column.header).join(',');
  const rows = requests.map((request) =>
    columns.map((column) => escapeCsvField(column.value(request))).join(','),
  );
  return [header, ...rows].map((line) => `${line}\n`).join('');
}

export function exportMyRequestsCsv(requests: ExportRequest[]): string {
  return toCsv(requests, MY_REQUEST_COLUMNS);
}

export function exportAllRequestsCsv(requests: ExportRequest[]): string {
  return toCsv(requests, ALL_REQUEST_COLUMNS);
}

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatDate } from '@/lib/format';
import type { RequestItem } from '../types';
import { StatusBadge } from './status-badge';

interface RequestTableProps {
  requests: RequestItem[];
  caption: string;
  /** Show the "Requested by" column (admin views). */
  showRequester?: boolean;
  detailHref: (id: number) => string;
}

export function RequestTable({ requests, caption, showRequester = false, detailHref }: RequestTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-canvas text-xs font-semibold tracking-wide text-ink-subtle uppercase">
          <tr>
            <th scope="col" className="px-5 py-3 sm:px-6">
              Request
            </th>
            <th scope="col" className="px-3 py-3">
              Status
            </th>
            {showRequester && (
              <th scope="col" className="hidden px-3 py-3 md:table-cell">
                Requested by
              </th>
            )}
            <th scope="col" className="hidden px-3 py-3 sm:table-cell">
              Submitted
            </th>
            <th scope="col" className="hidden px-3 py-3 lg:table-cell">
              Reviewed
            </th>
            <th scope="col" className="w-10 px-3 py-3">
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {requests.map((request) => (
            <tr key={request.id} className="transition-colors hover:bg-primary-soft/60">
              <td className="max-w-xs px-5 py-4 sm:max-w-md sm:px-6">
                <Link
                  href={detailHref(request.id)}
                  className="line-clamp-1 rounded-sm font-semibold text-ink hover:text-brand-crimson"
                >
                  {request.title}
                </Link>
                <span className="mt-0.5 block text-xs text-ink-subtle">{request.code}</span>
              </td>
              <td className="px-3 py-4">
                <StatusBadge status={request.status} />
              </td>
              {showRequester && (
                <td className="hidden px-3 py-4 md:table-cell">
                  <span className="block font-medium text-ink">{request.createdBy.name}</span>
                  <span className="block text-xs text-ink-subtle">{request.createdBy.email}</span>
                </td>
              )}
              <td className="hidden px-3 py-4 whitespace-nowrap text-ink-muted sm:table-cell">
                {formatDate(request.createdAt)}
              </td>
              <td className="hidden px-3 py-4 whitespace-nowrap text-ink-muted lg:table-cell">
                {request.reviewedAt ? formatDate(request.reviewedAt) : '—'}
              </td>
              <td className="px-3 py-4 text-ink-subtle">
                <ChevronRight className="size-4" aria-hidden="true" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

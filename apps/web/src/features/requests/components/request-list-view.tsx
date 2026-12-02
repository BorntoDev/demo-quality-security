'use client';

import { Inbox, Plus, RefreshCw, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, LoadingState, Skeleton } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { useApiQuery } from '@/lib/use-api-query';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { requestsApi } from '../api';
import type { RequestListParams } from '../types';
import { RequestFilters, type StatusFilter } from './request-filters';
import { RequestTable } from './request-table';

const PAGE_SIZE = 10;

interface RequestListViewProps {
  /** "user": own requests + create button. "admin": every request + requester column. */
  mode: 'user' | 'admin';
}

export function RequestListView({ mode }: RequestListViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(searchInput.trim());

  const params: RequestListParams = {
    page,
    pageSize: PAGE_SIZE,
    status: status === 'ALL' ? undefined : status,
    search: search || undefined,
  };
  const query = useApiQuery(JSON.stringify(params), (signal) => requestsApi.list(params, signal));
  const hasFilters = status !== 'ALL' || search !== '';

  function clearFilters() {
    setSearchInput('');
    setStatus('ALL');
    setPage(1);
  }

  return (
    <Card aria-label={mode === 'admin' ? 'All requests' : 'My requests'}>
      <RequestFilters
        search={searchInput}
        status={status}
        onSearchChange={(value) => {
          setSearchInput(value);
          setPage(1);
        }}
        onStatusChange={(value) => {
          setStatus(value);
          setPage(1);
        }}
      />

      {query.status === 'loading' && (
        <LoadingState label="Loading requests…">
          <div className="space-y-3 px-5 py-5 sm:px-6">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        </LoadingState>
      )}

      {query.status === 'error' && (
        <div className="p-5 sm:p-6">
          <Alert
            tone="error"
            title="Could not load requests"
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={query.reload}
                icon={<RefreshCw className="size-4" aria-hidden="true" />}
              >
                Try again
              </Button>
            }
          >
            {query.error.message}
          </Alert>
        </div>
      )}

      {query.status === 'success' && query.data.data.length === 0 && (
        hasFilters ? (
          <EmptyState
            icon={SearchX}
            title="No matching requests"
            description="Try another keyword or status."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Inbox}
            title="No requests yet"
            description={
              mode === 'user'
                ? 'Requests you submit will appear here with their approval status.'
                : 'Requests submitted by users will appear here.'
            }
            action={
              mode === 'user' && (
                <ButtonLink href="/requests/new" icon={<Plus className="size-4" aria-hidden="true" />}>
                  Create your first request
                </ButtonLink>
              )
            }
          />
        )
      )}

      {query.status === 'success' && query.data.data.length > 0 && (
        <>
          <RequestTable
            requests={query.data.data}
            caption={mode === 'admin' ? 'All requests' : 'My requests'}
            showRequester={mode === 'admin'}
            detailHref={(id) => (mode === 'admin' ? `/admin/requests/${id}` : `/requests/${id}`)}
          />
          <Pagination {...query.data.meta} onPageChange={setPage} />
        </>
      )}
    </Card>
  );
}

'use client';

import { Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { STATUS_META, REQUEST_STATUSES } from '../status';
import type { RequestStatus } from '../types';

export type StatusFilter = RequestStatus | 'ALL';

interface RequestFiltersProps {
  search: string;
  status: StatusFilter;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: StatusFilter) => void;
}

const OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  ...REQUEST_STATUSES.map((status) => ({ value: status, label: STATUS_META[status].label })),
];

export function RequestFilters({ search, status, onSearchChange, onStatusChange }: RequestFiltersProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:px-6 md:flex-row md:items-center md:justify-between">
      <div className="relative w-full md:max-w-sm">
        <label htmlFor="request-search" className="sr-only">
          Search requests
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
          aria-hidden="true"
        />
        <input
          id="request-search"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search title, description, REQ-0001"
          className="h-10 w-full rounded-sm border border-line-strong bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-ink-subtle hover:border-brand-pink focus:border-brand-crimson focus:ring-4 focus:ring-primary-soft focus:outline-none"
        />
      </div>

      <fieldset>
        <legend className="sr-only">Filter by status</legend>
        <div className="flex w-full overflow-x-auto rounded-md border border-line bg-canvas p-1 md:w-auto">
          {OPTIONS.map((option) => (
            <label key={option.value} className="flex-1 md:flex-none">
              <input
                type="radio"
                name="status-filter"
                value={option.value}
                checked={status === option.value}
                onChange={() => onStatusChange(option.value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'block cursor-pointer rounded-sm px-3 py-1.5 text-center text-sm font-medium whitespace-nowrap text-ink-muted transition-colors',
                  'hover:text-brand-burgundy peer-checked:bg-surface peer-checked:text-brand-burgundy peer-checked:shadow-sm',
                  'peer-focus-visible:outline-2 peer-focus-visible:outline-brand-crimson',
                )}
              >
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

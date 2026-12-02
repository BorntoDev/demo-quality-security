import { CircleCheck, CircleX, Clock, type LucideIcon } from 'lucide-react';
import type { RequestStatus } from './types';

interface StatusMeta {
  label: string;
  icon: LucideIcon;
  /** Badge colours — always shown together with the icon and the label text. */
  badgeClassName: string;
  iconClassName: string;
  /** Icon tile on summary cards. */
  tileClassName: string;
}

export const STATUS_META: Record<RequestStatus, StatusMeta> = {
  PENDING: {
    label: 'Pending',
    icon: Clock,
    badgeClassName: 'border-pending-border bg-pending-bg text-pending-fg',
    iconClassName: 'text-pending-icon',
    tileClassName: 'border border-pending-border bg-pending-bg text-pending-icon',
  },
  APPROVED: {
    label: 'Approved',
    icon: CircleCheck,
    badgeClassName: 'border-approved-border bg-approved-bg text-approved-fg',
    iconClassName: 'text-approved-icon',
    tileClassName: 'border border-approved-border bg-approved-bg text-approved-icon',
  },
  REJECTED: {
    label: 'Rejected',
    icon: CircleX,
    badgeClassName: 'border-rejected-border bg-rejected-bg text-rejected-fg',
    iconClassName: 'text-rejected-icon',
    tileClassName: 'border border-rejected-border bg-rejected-bg text-rejected-icon',
  },
};

export const REQUEST_STATUSES: RequestStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];

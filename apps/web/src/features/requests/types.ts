/** Types mirror the API responses (see Swagger: /api/docs). */
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserSummary {
  id: number;
  name: string;
  email: string;
}

export interface RequestItem {
  id: number;
  code: string;
  title: string;
  description: string;
  status: RequestStatus;
  createdBy: UserSummary;
  reviewedBy: UserSummary | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface RequestListParams {
  page?: number;
  pageSize?: number;
  status?: RequestStatus;
  search?: string;
  sort?: 'asc' | 'desc';
}

export interface DashboardSummary {
  scope: 'own' | 'all';
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

import { apiRequest } from '@/lib/http';
import type {
  DashboardSummary,
  Paginated,
  RequestItem,
  RequestListParams,
} from './types';
import type { RequestFormValues } from './validation';

/**
 * Request endpoints used by the UI. Components depend on this module (not on fetch),
 * so tests can mock it, or mock the network with MSW.
 */
export const requestsApi = {
  list(params: RequestListParams = {}, signal?: AbortSignal): Promise<Paginated<RequestItem>> {
    return apiRequest('requests', { query: { ...params }, signal });
  },

  get(id: number, signal?: AbortSignal): Promise<RequestItem> {
    return apiRequest(`requests/${id}`, { signal });
  },

  create(values: RequestFormValues): Promise<RequestItem> {
    return apiRequest('requests', {
      method: 'POST',
      body: { title: values.title.trim(), description: values.description.trim() },
    });
  },

  approve(id: number): Promise<RequestItem> {
    return apiRequest(`requests/${id}/approve`, { method: 'POST' });
  },

  reject(id: number, reason: string): Promise<RequestItem> {
    return apiRequest(`requests/${id}/reject`, { method: 'POST', body: { reason: reason.trim() } });
  },

  summary(signal?: AbortSignal): Promise<DashboardSummary> {
    return apiRequest('dashboard/summary', { signal });
  },
};

export type RequestsApi = typeof requestsApi;

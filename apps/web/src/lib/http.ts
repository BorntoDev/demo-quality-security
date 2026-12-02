/**
 * Browser-side HTTP client.
 *
 * All calls go to this app's own `/api/*` routes (the BFF), never directly to the
 * NestJS API: the session cookie is httpOnly, so only the Next.js server can read
 * the JWT and attach it. Components never call `fetch` themselves — they use the
 * feature API modules (e.g. features/requests/api.ts), which use this client.
 */

export type FieldErrors = Record<string, string>;

/** Error shape returned by the API (see apps/api AllExceptionsFilter). */
interface ApiErrorBody {
  statusCode?: number;
  message?: string;
  errors?: FieldErrors;
  requestId?: string;
}

export const NETWORK_ERROR_MESSAGE =
  'Unable to reach the server. Check your connection and try again.';
export const SERVER_ERROR_MESSAGE = 'Something went wrong on our side. Please try again.';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: FieldErrors = {},
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  return new ApiError(NETWORK_ERROR_MESSAGE, 0);
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  /** Redirect to /login when the session has expired (default: true). */
  redirectOnUnauthorized?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal, redirectOnUnauthorized = true } = options;

  const url = new URL(`/api/${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
  }

  if (response.status === 401 && redirectOnUnauthorized) {
    // Outside React there is no router; a full page load also clears all client state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/login?reason=session-expired');
  }

  if (!response.ok) {
    throw await readApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

async function readApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => ({}))) as ApiErrorBody;

  if (response.status >= 500) {
    return new ApiError(SERVER_ERROR_MESSAGE, response.status, {}, body.requestId);
  }
  return new ApiError(
    body.message ?? `Request failed (${response.status})`,
    response.status,
    body.errors ?? {},
    body.requestId,
  );
}

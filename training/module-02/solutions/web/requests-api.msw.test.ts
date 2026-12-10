// CASE 3 — Web: MSW, time and env (training/module-02/3_case_web_msw.md)
// Copy to: apps/web/src/features/requests/api.msw.test.ts
//
// requestsApi → apiRequest() → fetch(). MSW intercepts fetch at the network level, so the REAL
// apiRequest code runs (URL building, JSON, error mapping) — nothing in the app is mocked.
// Each handler is a Stub (canned response); capturing the request turns it into a Mock check.
// setup.ts uses onUnhandledRequest: 'error' — any call without a handler fails the test.
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { ApiError, NETWORK_ERROR_MESSAGE, SERVER_ERROR_MESSAGE } from '@/lib/http';
import { buildRequest } from '@/test/fixtures';
import { server } from '@/test/msw-server';
import { requestsApi } from './api';

describe('requestsApi (real HTTP client, network mocked with MSW)', () => {
  it('sends filters as query parameters and leaves out empty ones', async () => {
    let sentUrl: URL | undefined;
    server.use(
      http.get('*/api/requests', ({ request }) => {
        sentUrl = new URL(request.url);
        return HttpResponse.json({ data: [], meta: { page: 2, pageSize: 20, total: 0, totalPages: 0 } });
      }),
    );

    await requestsApi.list({ page: 2, status: 'PENDING', search: '' });

    expect(sentUrl?.pathname).toBe('/api/requests');
    expect(Object.fromEntries(sentUrl!.searchParams)).toEqual({ page: '2', status: 'PENDING' });
  });

  it('POSTs the trimmed form values as JSON', async () => {
    let sentBody: unknown;
    server.use(
      http.post('*/api/requests', async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(buildRequest(), { status: 201 });
      }),
    );

    await requestsApi.create({ title: '  New laptop  ', description: ' Old one is slow ' });

    expect(sentBody).toEqual({ title: 'New laptop', description: 'Old one is slow' });
  });

  it('turns a 400 response into an ApiError with field errors', async () => {
    server.use(
      http.post('*/api/requests/7/reject', () =>
        HttpResponse.json(
          { statusCode: 400, message: 'Validation failed', errors: { reason: 'Reason is required' } },
          { status: 400 },
        ),
      ),
    );

    const error = await requestsApi.reject(7, ' ').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, fieldErrors: { reason: 'Reason is required' } });
  });

  it('hides server details on 500 but keeps the requestId for support', async () => {
    server.use(
      http.get('*/api/requests/7', () =>
        HttpResponse.json({ message: 'PrismaClientKnownRequestError ...', requestId: 'req-123' }, { status: 500 }),
      ),
    );

    await expect(requestsApi.get(7)).rejects.toMatchObject({
      message: SERVER_ERROR_MESSAGE,
      status: 500,
      requestId: 'req-123',
    });
  });

  it('reports a network failure as status 0', async () => {
    server.use(http.get('*/api/dashboard/summary', () => HttpResponse.error()));

    await expect(requestsApi.summary()).rejects.toMatchObject({
      message: NETWORK_ERROR_MESSAGE,
      status: 0,
    });
  });
});

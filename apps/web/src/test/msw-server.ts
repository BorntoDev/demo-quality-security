import { setupServer } from 'msw/node';

/**
 * Mock API server for component tests. Add handlers per test:
 *
 *   server.use(http.get('/api/requests/7', () => HttpResponse.json(buildRequest())));
 */
export const server = setupServer();

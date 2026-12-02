// Runs before every test file (see vitest.config.mts)
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from './msw-server';

// MSW intercepts fetch() calls made by the API clients. Unhandled requests fail the test,
// so every test states exactly which API responses it depends on.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

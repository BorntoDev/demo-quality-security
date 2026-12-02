import { defineConfig } from 'vitest/config';

// Integration / e2e tests: boot the real Nest app against the database in DATABASE_URL.
// Start PostgreSQL first (docker compose up -d postgres) and seed it (npm run db:seed).
export default defineConfig({
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20_000,
  },
});

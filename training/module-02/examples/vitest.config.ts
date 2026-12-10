import { defineConfig } from 'vitest/config';

// No database, no network: every test controls time, randomness, env vars and HTTP itself.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      // skipFull: false — show files at 100% too (Vitest 4 hides them in the text table otherwise)
      reporter: [['text', { skipFull: false }], 'html', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/**/types.ts'],
    },
  },
});

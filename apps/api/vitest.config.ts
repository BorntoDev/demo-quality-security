import { defineConfig } from 'vitest/config';

// Unit tests: *.spec.ts next to the code they test (no database required)
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/main.ts', 'src/**/*.module.ts', 'src/**/*.dto.ts'],
    },
  },
});

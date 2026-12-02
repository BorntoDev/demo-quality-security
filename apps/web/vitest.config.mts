import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Component & unit tests (React Testing Library + MSW). E2E tests use Playwright (e2e/).
export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost:3000' } },
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/test/**', 'src/app/**/layout.tsx', 'src/**/*.test.{ts,tsx}'],
    },
  },
});

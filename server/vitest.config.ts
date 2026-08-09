import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./src/tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.d.ts',
        'src/tests/**',
        'src/**/__tests__/**',
        'src/server.ts', // Exclude entry point from unit coverage
        'src/app.ts', // Usually needs E2E tests, but we'll include it if requested
      ],
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      }
    },
    alias: {
      '@': path.resolve(__dirname, './src'),
    }
  }
});

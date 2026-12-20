import { defineConfig } from 'vitest/config';

// Server API tests run in Node, not the browser-only jsdom setup.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['server/**/*.test.js'],
    testTimeout: 30_000,
    minWorkers: 1,
    maxWorkers: 1,
  },
});

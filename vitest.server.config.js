import { defineConfig } from 'vitest/config';

// Server API tests run in Node, without the browser-only jsdom setup.
// Keep them in the same CI gate as the client test suite.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['server/**/*.test.js'],
    testTimeout: 30_000,
    minWorkers: 1,
    maxWorkers: 1,
  },
});

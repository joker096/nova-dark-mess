import { defineConfig, devices } from '@playwright/test';

/**
 * Visual regression runs against the production build instead of the dev
 * server: the dev bundle is much slower to transform and pixel output is what
 * users get from a release build.
 *
 * Baselines are chromium-only. Run `npm run test:visual -- --update-snapshots`
 * after an intentional visual change.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.visual.spec.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // A tall viewport keeps most of the virtualized transcript mounted, so
        // element screenshots do not race the list's windowing.
        viewport: { width: 1280, height: 2400 },
        launchOptions: {
          args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
        },
      },
    },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});

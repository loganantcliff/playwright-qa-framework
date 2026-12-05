import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 3000);
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI, // a stray test.only must never silently shrink the CI run
  retries: isCI ? 1 : 0, // one retry in CI; a test that only passes on retry is reported as flaky
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },

  reporter: isCI
    ? [['github'], ['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    testIdAttribute: 'data-testid',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'api',
      testDir: './tests/api',
    },
    {
      name: 'chromium',
      testMatch: /(ui|a11y)\/.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      testMatch: /ui\/.*\.spec\.ts/,
      grep: /@smoke/, // smoke coverage on a phone-sized viewport
      use: { ...devices['Pixel 7'] },
    },
  ],

  // Starts the demo app before the run (and reuses it locally if already running).
  // Set BASE_URL to point the suite at another environment instead.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node app/server.js',
        url: `${BASE_URL}/api/health`,
        env: { PORT: String(PORT) },
        reuseExistingServer: !isCI,
        timeout: 30_000,
      },
});

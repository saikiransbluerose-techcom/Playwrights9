// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './SiemensApplication',
  reporter: [['list']], 
  timeout: 120_000,
  expect: { timeout: 5_000 },
  retries: 0,
  use: {
    headless: true,
    launchOptions: {
      slowMo: 800,
      args: [
        '--disable-extensions',
        '--disable-popup-blocking',
        '--no-sandbox',
        '--disable-web-security',
        '--allow-running-insecure-content',
        '--disable-features=BlockInsecurePrivateNetworkRequests',
      ],
    },
    actionTimeout: 20_000,
    navigationTimeout: 30_000,

    // ✅ Enable video for all tests
    video: 'on', // or 'retain-on-failure' to save only failed tests

    screenshot: 'off',
    trace: 'off',
    testIdAttribute: 'data-test-id',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'chrome',   use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'edge',     use: { ...devices['Desktop Edge'], channel: 'msedge' } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
  ],
});
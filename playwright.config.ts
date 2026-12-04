import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  // my-bookings.spec deletes every user-1 booking after the seed range, which would race book.spec's own bookings.
  workers: 1,
  use: { baseURL: `http://127.0.0.1:${PORT}`, browserName: 'chromium' },
  webServer: {
    command: 'npm run seed && npm run build && npm run start',
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { DB_PATH: 'data/e2e.db', APP_NOW: '2026-12-01T10:40', PORT: String(PORT) },
  },
});

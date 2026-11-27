import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const port = 3100;

export default defineConfig({
  testDir: 'tests',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  // Runs the production build (API serving the SPA) against a throwaway data file.
  webServer: {
    command: 'pnpm build && pnpm start',
    cwd: '..',
    url: `http://localhost:${port}`,
    env: { PORT: String(port), DATA_FILE: join(tmpdir(), `todos-e2e-${Date.now()}.json`) },
  },
});

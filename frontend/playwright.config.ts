import { defineConfig } from '@playwright/test';

const API = 'http://localhost:3100/api/v1';
const WEB = 'http://localhost:5174';

/** Kompyuterdagi brauzer ishlatiladi, alohida yuklab olinmaydi: Windows'da Edge, CI'da Chrome. */
const channel = process.env.E2E_BROWSER ?? (process.platform === 'win32' ? 'msedge' : 'chrome');

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: WEB, channel, viewport: { width: 1440, height: 900 }, screenshot: 'only-on-failure', trace: 'off' },
  webServer: [
    { command: 'node scripts/e2e-server.mjs', cwd: '../backend', url: `${API}/health`, timeout: 90_000 },
    { command: 'npx vite --port 5174 --strictPort', url: WEB, env: { VITE_API_URL: API }, timeout: 30_000 },
  ],
});

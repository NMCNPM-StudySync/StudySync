import { defineConfig } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { resolveTestDatabase } from './helpers/safety';

const db = resolveTestDatabase();

const API_PORT = Number(process.env.E2E_API_PORT ?? 3100);
const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 4173);
const API_BASE = `http://127.0.0.1:${API_PORT}`;
const WEB_BASE = `http://127.0.0.1:${WEB_PORT}`;

const CHROME_CANDIDATES = [
  process.env.PLAYWRIGHT_CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter((p): p is string => Boolean(p));

const localExecutable = CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate));

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: WEB_BASE,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1366, height: 900 },
    ...(localExecutable ? { launchOptions: { executablePath: localExecutable } } : {}),
  },
  webServer: [
    {
      command: 'npm run build && node dist/server.js',
      cwd: path.resolve(__dirname, '../backend'),
      url: `${API_BASE}/health`,
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        NODE_ENV: 'test',
        PORT: String(API_PORT),
        DATABASE_URL: db.url,
        DIRECT_URL: db.url,
        PGSSLMODE: 'disable',
        CORS_ORIGIN: WEB_BASE,
        JWT_SECRET: 'e2e-test-secret-khong-dung-o-production-0123456789',
        AUTH_RATE_LIMIT_REGISTER_MAX: '1000',
        AUTH_RATE_LIMIT_LOGIN_MAX: '1000',
        REMINDER_POLL_SECONDS: process.env.E2E_REMINDER_POLL_SECONDS ?? '2',
      },
    },
    {
      command: `npm run build && npx vite preview --host 127.0.0.1 --port ${WEB_PORT} --strictPort`,
      cwd: path.resolve(__dirname, '../frontend'),
      url: WEB_BASE,
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        NODE_ENV: 'production',
        VITE_API_URL: `${API_BASE}/api`,
        VITE_USE_MOCK: 'false',
      },
    },
  ],
});

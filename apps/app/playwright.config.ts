import { defineConfig, devices } from '@playwright/test';
import { localSupabase } from './e2e/support/local-supabase';

// E2E selalu memakai Supabase LOKAL (Docker), tidak pernah project cloud di `.env.local`:
// variabel proses di bawah mengalahkan file .env milik Vite.
const local = localSupabase();
const PORT = 5190;
// `pnpm test:e2e:csp`: build produksi + CSP Tauri sebagai <meta> (vite-plugin-tauri-csp.ts).
const cspCheck = process.env.E2E_CSP === '1';
// `pnpm test:e2e:offline`: build produksi dengan service worker; server dev tidak memilikinya.
const offlineCheck = process.env.E2E_OFFLINE === '1';
const production = cspCheck || offlineCheck;

export default defineConfig({
  testDir: './e2e',
  ...(offlineCheck ? { testMatch: '**/offline.spec.ts' } : { testIgnore: '**/offline.spec.ts' }),
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: production
      ? `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`
      : `pnpm exec vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: production ? 300_000 : 120_000,
    env: {
      VITE_SUPABASE_URL: local.url,
      VITE_SUPABASE_ANON_KEY: local.anonKey,
      ...(cspCheck ? { VITE_CSP_CHECK: '1' } : {}),
    },
  },
});

import { defineConfig, devices } from '@playwright/test';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './e2e/fixtures/env';

const PORT = 4173;

export default defineConfig({
  testDir: './e2e/specs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'chromium', testIgnore: /\.mobile\.spec\.ts$/, use: { ...devices['Desktop Chrome'] } },
    // Narrow-viewport smoke checks only (*.mobile.spec.ts), Chromium-based so CI needs no extra browser.
    {
      name: 'mobile',
      testMatch: /\.mobile\.spec\.ts$/,
      use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } },
    },
  ],
  webServer: {
    // Mode ads-e2e: the ad gate treats this dev server as a production build (src/config/third-party.ts).
    command: `npm run dev:remote -- --port ${PORT} --strictPort --mode ads-e2e`,
    url: `http://localhost:${PORT}`,
    // Never attach to an existing server: it would not have the dummy Supabase env.
    reuseExistingServer: false,
    timeout: 60_000,
    // Dummy values: the app needs them to boot, and every request to this origin is mocked.
    env: {
      VITE_SUPABASE_URL: SUPABASE_URL,
      VITE_SUPABASE_ANON_KEY: SUPABASE_ANON_KEY,
      VITE_GA_MEASUREMENT_ID: '',
      VITE_ADSENSE_SLOT_HOME_SIDEBAR: '1111111111',
      VITE_ADSENSE_SLOT_HOME_LIST: '2222222222',
    },
  },
});

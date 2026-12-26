import { defineConfig } from '@playwright/test';

// Run against the ordinary local preview or a local shared-media stage.
// For the latter set BPMF_COLD_BASE_URL to the versioned local build URL.
const sharedBase = process.env.BPMF_COLD_BASE_URL;
const baseURL = sharedBase || 'http://127.0.0.1:4173/AiHankApps/bpmf/';
const executablePath = process.env.AUDIT_EXECUTABLE;

export default defineConfig({
  testDir: 'e2e',
  testMatch: 'bpmf-orientation-cold-prompt.spec.ts',
  workers: 1,
  timeout: 45000,
  expect: { timeout: 7000 },
  reporter: 'list',
  use: {
    baseURL,
    hasTouch: true,
    isMobile: true,
    actionTimeout: 8000,
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: sharedBase ? undefined : {
    command: 'npm run build && npm run preview -- --host 127.0.0.1',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180000,
  },
});

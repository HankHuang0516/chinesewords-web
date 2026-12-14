import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173/AiHankApps/chinesewords/',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'ipad',
      use: { viewport: { width: 1024, height: 768 }, hasTouch: true },
    },
    {
      // iPad Safari 實測：WebKit 引擎、同 iPad 尺寸（WEB-PLAN 第 10 節）
      name: 'webkit-ipad',
      use: { browserName: 'webkit', viewport: { width: 1024, height: 768 }, hasTouch: true },
    },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173/AiHankApps/chinesewords/',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});

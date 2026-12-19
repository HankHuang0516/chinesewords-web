// art-slots 截圖：先 npm run build && npm run preview，再 node scripts/shots-m3.mjs
// 存 docs/pr-assets/art-slots-bg/（PNG 無法經 connector commit，見 PR 說明）
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const OUT = 'docs/pr-assets/art-slots-bg';
mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE_URL ?? 'http://localhost:4173/AiHankApps/chinesewords';
const browser = await chromium.launch();
for (const [name, viewport] of [
  ['ipad', { width: 1024, height: 768 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  const page = await browser.newPage({ viewport, hasTouch: true });
  await page.goto(`${BASE}/#/`);
  await page.waitForSelector('[data-testid="lesson-card"]');
  await page.waitForTimeout(1000); // 首次語音提示
  await page.screenshot({ path: `${OUT}/${name}-home.png` });
  await page.goto(`${BASE}/#/lesson/k1-01`);
  await page.waitForSelector('[data-testid="station"]');
  await page.screenshot({ path: `${OUT}/${name}-map.png` });
  await page.goto(`${BASE}/#/lesson/k1-01/quiz/0`);
  await page.waitForSelector('[data-testid="tile"]');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${name}-quiz.png` });
  await page.goto(`${BASE}/#/lesson/k1-01/story`);
  await page.waitForSelector('[data-testid="story-page"]');
  await page.screenshot({ path: `${OUT}/${name}-story.png` });
  await page.goto(`${BASE}/#/about`);
  await page.waitForSelector('[data-testid="about-link"]');
  await page.screenshot({ path: `${OUT}/${name}-about.png` });
  await page.goto(`${BASE}/#/parent`);
  await page.waitForSelector('[data-testid="parent-lesson"]');
  await page.screenshot({ path: `${OUT}/${name}-parent.png` });
  await page.close();
  console.log(name, 'done');
}
await browser.close();

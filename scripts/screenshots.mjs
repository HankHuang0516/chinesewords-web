// 截圖：每種畫面 iPad 1024×768 與手機 390×844 各一張，存 docs/pr-assets/m1/
// 用法：先 npm run build && npm run preview，再 node scripts/screenshots.mjs
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const OUT = 'docs/pr-assets/m1';
mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE_URL ?? 'http://localhost:4173';

const progress = {
  version: 1,
  chars: {
    'k1-01': {
      拍: { learnedAt: '2026-12-14T00:00:00Z', writeCount: 1, mistakes: 1, lastPracticedAt: '2026-12-14T00:00:00Z' },
      手: { learnedAt: '2026-12-14T00:00:00Z', writeCount: 1, mistakes: 0, lastPracticedAt: '2026-12-14T00:00:00Z' },
    },
  },
  quizStars: {},
  quizMistakes: [],
  totalSeconds: 0,
};

async function drag(page, char, slotIndex) {
  const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first();
  const slot = page.locator(`[data-testid="slot"][data-index="${slotIndex}"]`);
  const tb = await tile.boundingBox();
  const sb = await slot.boundingBox();
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(250);
}

const browser = await chromium.launch();
for (const [name, viewport] of [
  ['ipad', { width: 1024, height: 768 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  const page = await browser.newPage({ viewport, hasTouch: true });
  await page.addInitScript((p) => {
    localStorage.setItem('chinesewords-progress', JSON.stringify(p));
  }, progress);

  await page.goto(`${BASE}/#/`);
  await page.waitForSelector('[data-testid="lesson-card"]');
  await page.screenshot({ path: `${OUT}/${name}-home.png` });

  await page.goto(`${BASE}/#/lesson/k1-01`);
  await page.waitForSelector('[data-testid="station"]');
  await page.screenshot({ path: `${OUT}/${name}-map.png` });

  await page.goto(`${BASE}/#/lesson/k1-01/char/${encodeURIComponent('拍')}/stroke`);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/${name}-char.png` });

  await page.goto(`${BASE}/#/lesson/k1-01/char/${encodeURIComponent('拍')}/word`);
  await page.waitForSelector('[data-testid="tile"]');
  await page.screenshot({ path: `${OUT}/${name}-word.png` });

  await page.goto(`${BASE}/#/lesson/k1-01/char/${encodeURIComponent('拍')}/sentence`);
  await page.waitForSelector('[data-testid="btn-scatter"]');
  await page.screenshot({ path: `${OUT}/${name}-sentence-show.png` });
  await page.click('[data-testid="btn-scatter"]');
  await page.waitForSelector('[data-testid="tile"]');
  await page.screenshot({ path: `${OUT}/${name}-sentence-build.png` });
  await drag(page, '拍', 0);
  await drag(page, '一', 1);
  await drag(page, '拍', 2);
  await page.waitForSelector('[data-testid="emoji-pic"]');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}-sentence-done.png` });

  await page.close();
  console.log(name, 'done');
}
await browser.close();

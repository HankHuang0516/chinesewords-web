import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';

const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8')) as Lesson;

async function drop(page: Page, char: string) {
  const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first();
  const slot = page.getByTestId('slot').first();
  await tile.scrollIntoViewIfNeeded();
  const t = await tile.boundingBox(), s = await slot.boundingBox();
  if (!t || !s) throw new Error('找不到測驗字卡或空格');
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2, { steps: 12 });
  await page.mouse.up();
}

// #1330 guard: while the next background is still loading/decoding, the
// previous decoded background must stay on screen (no grey-white flash).
// On the old code the <img> src swapped immediately, so frames with an
// incomplete image appear and this test fails.
test('答錯換背景時舊背景連續存在，不露灰白', async ({ page }, testInfo) => {
  const size = testInfo.project.name === 'mobile' ? 'phone' : 'tablet';
  await unlockQuizzesForTest(page, 'k1-01');
  await page.route(`**/art/bg/quiz-wrong-${size}.webp`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto('./#/lesson/k1-01/quiz/0');
  const bg = page.getByTestId('screen-bg');
  await expect(bg).toHaveAttribute('data-bg-id', `bg/quiz-${size}`);
  await expect.poll(() =>
    bg.locator('img').evaluate((img) => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0),
  ).toBe(true);

  await page.evaluate(() => {
    const w = window as unknown as { __bgGaps: number; __bgStop: boolean };
    w.__bgGaps = 0;
    w.__bgStop = false;
    const tick = () => {
      const img = document.querySelector('.screen-bg-img');
      if (!(img instanceof HTMLImageElement) || !img.complete || img.naturalWidth === 0) w.__bgGaps += 1;
      if (!w.__bgStop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const item = lesson.quizzes[0].items[0];
  await drop(page, item.options.find((char) => char !== item.answer)!);
  await expect(bg).toHaveAttribute('data-bg-id', `bg/quiz-wrong-${size}`, { timeout: 10000 });
  const gaps = await page.evaluate(() => {
    const w = window as unknown as { __bgGaps: number; __bgStop: boolean };
    w.__bgStop = true;
    return w.__bgGaps;
  });
  expect(gaps).toBe(0);
});

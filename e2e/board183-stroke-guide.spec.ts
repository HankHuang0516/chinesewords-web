import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { CharData, Lesson } from '../src/data/types';
import { writeCharacter } from './write-character';

/* 看板 #183：寫錯播紅色筆順引導（照方向描一次），連續寫錯每次都播，
   播完重寫同一筆、寫對才進下一筆；引導不擋筆。 */

const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8')) as Lesson;
const character = lesson.chars.find((item) => item.char === '拍')!;

/** 故意把指定筆劃反方向寫（收筆到起筆），觸發 onMistake。 */
async function writeStrokeReversed(page: Page, data: CharData, strokeIndex: number) {
  const box = (await page.locator('.writer-host svg').boundingBox())!;
  const scale = (box.width - 24) / 1024;
  const pts = [...data.hanziWriter.medians[strokeIndex]]
    .reverse()
    .map(([x, y]) => ({ x: box.x + 12 + x * scale, y: box.y + 12 + (900 - y) * scale }));
  await page.mouse.move(pts[0].x, pts[0].y);
  await page.mouse.down();
  for (const pt of pts.slice(1)) await page.mouse.move(pt.x, pt.y, { steps: 3 });
  await page.mouse.up();
}

test('寫錯播紅色引導、連續寫錯再播、寫對才進下一筆', async ({ page }) => {
  await page.goto(`./#/lesson/k1-01/char/${encodeURIComponent(character.char)}/stroke`);
  const writer = page.getByTestId('writer-box');
  await expect(writer).toHaveAttribute('data-phase', 'quiz', { timeout: 30_000 });
  await writer.scrollIntoViewIfNeeded();

  // 第一筆故意寫錯 → 紅色引導出現，指向第一筆
  await writeStrokeReversed(page, character, 0);
  const hint = page.getByTestId('stroke-mistake-hint');
  await expect(hint).toBeVisible();
  await expect(hint).toHaveAttribute('data-stroke', '0');
  await expect(hint).toHaveAttribute('data-guide', 'red-median');
  const firstRevision = await hint.getAttribute('data-revision');
  const guide = hint.locator('.stroke-guide-path');
  await expect(guide).toHaveCount(1);
  const strokeColor = await guide.evaluate((el) => getComputedStyle(el).stroke);
  expect(strokeColor).toBe('rgb(214, 40, 40)');
  // 方向描繪：dashoffset 由 1 往 0 走（不是整筆同時變色／閃爍）
  // 某些瀏覽器會將 SVG dashoffset 序列化為帶 px 的 CSS 字串。
  const readOffset = () => guide.evaluate((el) => Number.parseFloat(getComputedStyle(el).strokeDashoffset));
  const offsetA = await readOffset();
  expect(Number.isFinite(offsetA)).toBe(true);
  await page.waitForTimeout(250);
  const offsetB = await readOffset();
  expect(Number.isFinite(offsetB)).toBe(true);
  expect(offsetB).toBeLessThan(offsetA);

  // 引導播完消失，仍停在同一筆可重寫
  await expect(hint).toHaveCount(0, { timeout: 5_000 });
  await expect(writer).toHaveAttribute('data-phase', 'quiz');

  // 連續寫錯同一筆 → 再次播引導（新 revision）
  await writeStrokeReversed(page, character, 0);
  await expect(hint).toBeVisible();
  await expect(hint).toHaveAttribute('data-stroke', '0');
  expect(await hint.getAttribute('data-revision')).not.toBe(firstRevision);
  await expect(hint).toHaveCount(0, { timeout: 5_000 });

  // 寫對全部筆劃才完成（未寫對不進下一筆由 quiz 本身保證）
  await writeCharacter(page, character);
  await expect(page.getByTestId('btn-next')).toBeEnabled();
});

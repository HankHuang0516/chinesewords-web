import { expect, type Page } from '@playwright/test';
import type { CharData } from '../src/data/types';

export async function writeCharacter(page: Page, data: CharData) {
  const writer = page.getByTestId('writer-box');
  await expect(writer).toHaveAttribute('data-phase', 'quiz', { timeout: 30_000 });
  await writer.scrollIntoViewIfNeeded();
  const box = (await page.locator('.writer-host svg').boundingBox())!;
  const scale = (box.width - 24) / 1024;
  for (const stroke of data.hanziWriter.medians) {
    const pts = stroke.map(([x, y]) => ({ x: box.x + 12 + x * scale, y: box.y + 12 + (900 - y) * scale }));
    await page.mouse.move(pts[0].x, pts[0].y);
    await page.mouse.down();
    for (const pt of pts.slice(1)) await page.mouse.move(pt.x, pt.y, { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(120);
  }
  await expect(writer).toHaveAttribute('data-phase', 'done');
}

/** 在白紙默寫板上照 medians 寫一次（不交卷）。 */
export async function drawOnDictationBoard(page: Page, data: CharData) {
  const board = page.getByTestId('dictation-board');
  await expect(board).toBeVisible();
  const box = (await board.boundingBox())!;
  for (const stroke of data.hanziWriter.medians) {
    const pts = stroke.map(([x, y]) => ({
      x: box.x + (x / 1024) * box.width,
      y: box.y + ((900 - y) / 1024) * box.height,
    }));
    await page.mouse.move(pts[0].x, pts[0].y);
    await page.mouse.down();
    for (const pt of pts.slice(1)) await page.mouse.move(pt.x, pt.y, { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(80);
  }
}

/** 寫字關下一步 → 白紙默寫寫對交卷 → 下一關（>=80 不重現）。 */
export async function passDictation(page: Page, data: CharData) {
  await page.locator('[data-testid="btn-next"]').click();
  await drawOnDictationBoard(page, data);
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('dictation-score')).toBeVisible();
  await page.getByTestId('btn-dictation-next').click();
}

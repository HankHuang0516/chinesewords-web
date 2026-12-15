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

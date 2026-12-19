import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { writeCharacter } from './write-character';

const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8')) as Lesson;
const character = lesson.chars.find(item => item.char === '拍')!;

test('筆順和描寫是獨立畫架，放大描寫後仍可寫完並回看筆順', async ({ page }) => {
  await page.goto(`./#/lesson/k1-01/char/${encodeURIComponent(character.char)}/stroke`);
  const preview = page.getByTestId('stroke-demo-board');
  const writing = page.getByTestId('writer-box');
  await expect(preview.locator('svg')).toBeVisible();
  await expect(writing.locator('svg').first()).toBeVisible();
  const before = (await writing.boundingBox())!;
  expect((await preview.boundingBox())!.x).toBeLessThan(before.x);
  await expect(page.locator('.flow-stroke .flow-dots')).toHaveCount(0);
  await expect(page.getByTestId('btn-next')).toBeDisabled();

  await page.getByTestId('btn-rewrite').click();
  await expect(preview).toBeHidden();
  await expect.poll(async () => (await writing.boundingBox())!.width).toBeGreaterThan(before.width + 25);
  const glyph = writing.locator('.writer-host > svg');
  await expect.poll(async () => glyph.evaluate(el => {
    const svg = el as SVGSVGElement;
    return Math.abs(svg.width.baseVal.value - svg.parentElement!.clientWidth);
  })).toBeLessThanOrEqual(1);
  for (const id of ['btn-flow-back', 'btn-rewrite', 'btn-replay', 'btn-say', 'btn-next']) {
    await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
  }
  await writeCharacter(page, character);
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  await page.getByTestId('btn-replay').click();
  await expect(preview).toBeVisible();
  await expect(writing).toHaveAttribute('data-phase', 'done', { timeout: 30000 });
  await expect(page.getByTestId('btn-next')).toBeEnabled();
});

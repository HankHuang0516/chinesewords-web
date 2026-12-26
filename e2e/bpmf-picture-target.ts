import { expect, type Page } from '@playwright/test';
import type { Lesson } from '../src/data/types';

// Read the displayed prompt and independently match it to the lesson fixture.
// Do not assume adjacent pairs or read the component's selected-answer state.
export async function pictureTarget(page: Page, lesson: Lesson) {
  const target = page.getByTestId('picquiz-target');
  await expect(target).toBeVisible();
  const symbol = target.locator('.picquiz-symbol');
  const toSymbol = await symbol.count() === 0;
  const display = (await (toSymbol ? target.locator('.picquiz-word') : symbol).textContent())?.trim();
  const candidates = lesson.chars.filter(c =>
    toSymbol ? c.say.replace(/\[\[[^\]]*\]\]/g, '') === display : c.char === display);
  expect(candidates, '畫面題目對應課程唯一正解').toHaveLength(1);
  const char = candidates[0].char;
  const word = candidates[0].say.replace(/\[\[[^\]]*\]\]/g, '');
  const kind = toSymbol ? '看圖找符號' : '聽音選圖';
  return { char, word, kind, key: kind + '|' + char };
}
export async function returnPictureResult(page: Page, lessonId: string, stars: number) {
  await expect(page.getByTestId('picquiz-finished')).toBeVisible();
  await expect(page.getByTestId('picquiz-stars')).toHaveAttribute('aria-label', `得到 ${stars} 顆星`);
  await expect(page.getByTestId('btn-next-level')).toHaveText(/下一關/);
  await page.getByTestId('btn-picquiz-back').click();
  await expect(page).toHaveURL(new RegExp('#/lesson/' + lessonId + '$'));
}

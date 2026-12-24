import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import type { Lesson } from '../src/data/types';
import { unlockQuizzesForTest } from './story-progress-fixture';

async function overlappingPixels(art: Locator, protectedElements: string) {
  return art.evaluate((element, selector) => {
    const a = element.getBoundingClientRect();
    if (!a.width || !a.height || getComputedStyle(element).visibility === 'hidden') return [];
    const hits: string[] = [];
    for (const control of document.querySelectorAll(selector)) {
      const b = control.getBoundingClientRect();
      if (!(b.width && b.height)) continue;
      const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (width > 0.5 && height > 0.5) hits.push((control.textContent ?? '').trim().slice(0, 60));
    }
    return hits;
  }, protectedElements);
}

async function completeQuiz(page: Page, id: string) {
  const lesson = JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8')) as Lesson;
  await page.goto(`./#/lesson/${id}/quiz/0`);
  for (const item of lesson.quizzes[0].items) {
    await page.getByTestId('tile').filter({ hasText: item.answer }).first().click();
    await page.getByTestId('slot').click();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
}

for (const [width, height] of [[360,640],[360,780],[412,730],[1024,768]]) {
  test(`${width}×${height}：黏土裝飾不覆蓋結算按鈕或關於文字`, async ({ page }, info) => {
    test.skip(info.project.name === 'mobile' ? width > 600 : width < 600,
      '手機使用行動 Chromium；平板使用 Chromium／WebKit');
    await page.setViewportSize({ width, height });
    await unlockQuizzesForTest(page, 'k1-00', 'k1-01');
    for (const id of ['k1-00','k1-01']) {
      await completeQuiz(page, id);
      const art = page.locator('img.r1-result-kids');
      if (width >= 412) await expect(art).toBeVisible();
      const controls = '.quiz-finished button, .quiz-finished h1';
      expect.soft(await overlappingPixels(art, controls), `${id} 結算`).toEqual([]);
      const next = page.getByTestId('btn-next-stage'); // 看板 #982：右邊下一關
      const replay = page.getByRole('button', { name:'再玩一次' });
      await expect(next).toBeInViewport({ ratio:1 });
      await expect(replay).toBeInViewport({ ratio:1 });
      await page.getByRole('button', { name: '回地圖' }).click(); // 看板 #982：回地圖在左上返回鈕
      await expect(page).toHaveURL(new RegExp(`/lesson/${id}$`));
    }
    await page.route('**/BUILD.txt', route => route.fulfill({
      status:200, contentType:'text/plain', body:'test-fixture\nbuilt: 2026-12-16 04:30:00 +0800\n',
    }));
    await page.goto('./#/about');
    await expect(page.getByTestId('about-build')).toContainText('2026-12-16 04:30:00');
    const rainbow = page.locator('img.r1-about-rainbow');
    // #203/#467: the emblem is hidden behind the opaque about panel at
    // every size; it must stay hidden and cover no copy.
    await expect(rainbow).toBeHidden();
    expect(await overlappingPixels(rainbow, '.clay-about button, .clay-about h1, .clay-about h2, .about-box p')).toEqual([]);
  });
}

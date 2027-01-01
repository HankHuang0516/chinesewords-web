import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { turnToLastPart, turnToStoryPage, unlockStoriesForTest } from './story-progress-fixture';

for (const id of ['hanlin-g4-a-l01', 'hanlin-g4-b-l12']) {
  const lesson = JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
  test(`${id} 末頁首屏操作可點，長文可讀到底`, async ({ page }) => {
    // Keep this phone regression in every project, including default tablet runs.
    if ((page.viewportSize()?.width ?? 0) > 640) await page.setViewportSize({ width: 390, height: 844 });
    await unlockStoriesForTest(page, id);
    await page.goto(`./#/lesson/${id}/story`);
    const story = page.getByTestId('story-page');
    await turnToStoryPage(page, lesson.story.pages.length - 1);
    // 還沒看到最後一段，先不出現「完成」
    if (Number(await story.getAttribute('data-parts')) > 1) await expect(page.getByTestId('btn-course-complete')).toHaveCount(0);
    await turnToLastPart(page);
    const award = page.getByTestId('btn-course-complete');
    const map = page.getByTestId('btn-back-map');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('last-page-first-screen.png'), animations: 'disabled' });
    await expect(award).toBeInViewport({ ratio: 1, timeout: 20000 });
    await expect(map).toBeInViewport({ ratio: 1, timeout: 20000 });
    const lastLine = story.locator('.ruby-line .ruby').last();
    await lastLine.scrollIntoViewIfNeeded();
    await expect(lastLine).toBeInViewport({ ratio: 1 });
    const bounds = await page.evaluate(() => {
      const footer = document.querySelector('.r3-story-finish')!.getBoundingClientRect();
      const glyphs = document.querySelectorAll('.story-words .ruby');
      const text = glyphs[glyphs.length - 1].getBoundingClientRect();
      return { gap: footer.top - text.bottom, overflow: document.documentElement.scrollWidth - innerWidth };
    });
    expect(bounds.gap).toBeGreaterThanOrEqual(0);
    expect(bounds.overflow).toBeLessThanOrEqual(1);
    await expect(award).toBeInViewport({ ratio: 1 });
    await expect(map).toBeInViewport({ ratio: 1 });
    await award.click();
    await expect(page.getByTestId('course-finished')).toBeVisible();
    await page.getByRole('button', { name: '回故事書' }).click();
    await expect(story).toHaveAttribute('data-page', String(lesson.story.pages.length - 1));
    await expect(award).toBeInViewport({ ratio: 1 });
    await map.click();
    await expect(page).toHaveURL(new RegExp(`#/lesson/${id}$`));
  });
}

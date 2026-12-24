import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { Lesson } from '../src/data/types';
import { emptyProgress, markLearned } from '../src/progress/progress';

export async function unlockStoriesForTest(page: Page, ...ids: string[]) {
  let progress = emptyProgress();
  for (const id of ids) {
    const lesson = JSON.parse(readFileSync(`public/content/${id}.json`,'utf8')) as Lesson;
    for (const c of lesson.chars) progress = markLearned(progress, id, c.char);
    progress.quizStars[id] = lesson.quizzes.map(() => 1);
  }
  await page.addInitScript(value => localStorage.setItem('chinesewords-progress', JSON.stringify(value)), progress);
}

/** Deep-link tests still obey real quiz unlocks; seed only learned letters. */
export async function unlockQuizzesForTest(page: Page, ...ids: string[]) {
  let progress = emptyProgress();
  for (const id of ids) {
    const lesson = JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8')) as Lesson;
    for (const data of lesson.chars) progress = markLearned(progress, id, data.char);
  }
  await page.addInitScript(chars => {
    const progress = JSON.parse(localStorage.getItem('chinesewords-progress') ?? '{"version":1}');
    localStorage.setItem('chinesewords-progress', JSON.stringify({...progress, chars: {...progress.chars, ...chars}}));
  }, progress.chars);
}

/** 長的故事一頁分好幾段，「下一頁」先翻完這一頁的字；翻到第 index 頁（0 起）為止。 */
export async function turnToStoryPage(page: Page, index: number) {
  const story = page.getByTestId('story-page');
  await story.and(page.locator('[data-parts]')).waitFor();
  for (let turns = 0; turns < 80 && Number(await story.getAttribute('data-page')) < index; turns++) {
    await page.getByTestId('btn-next-page').click();
  }
  await story.and(page.locator(`[data-page="${index}"]`)).waitFor();
}

/** 翻到這一頁的最後一段。 */
export async function turnToLastPart(page: Page) {
  const story = page.getByTestId('story-page');
  await story.and(page.locator('[data-parts]')).waitFor();
  const parts = Number(await story.getAttribute('data-parts'));
  while (Number(await story.getAttribute('data-part')) < parts - 1) await page.getByTestId('btn-next-page').click();
}

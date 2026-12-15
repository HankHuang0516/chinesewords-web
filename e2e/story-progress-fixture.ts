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

import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Lesson } from '../src/data/types';
import type { Progress } from '../src/progress/progress';
import { pictureTarget, returnPictureResult } from './bpmf-picture-target';

function loadLesson(id: string): Lesson {
  return JSON.parse(readFileSync(new URL(`../public/content/${id}.json`, import.meta.url), 'utf8'));
}

const lesson = loadLesson('bpmf-07');
const started = loadLesson('bpmf-08');
const unseenId = 'bpmf-09';
const pictureSlot = 10;
const learnedAt = '2026-12-20T00:00:00Z';
const learned = { learnedAt, lastPracticedAt: learnedAt, writeCount: 1, mistakes: 0 };

function previousProgress(): Progress {
  const progress: Progress = {
    version: 1, totalSeconds: 0, chars: {}, quizStars: {}, quizMistakes: [], storyRead: {},
  };
  // Six earlier lessons already earned both sets of stars; lesson 7 has
  // regular quiz stars only. Lesson 8 started handwriting, but has no stars.
  for (let n = 1; n <= 7; n++) {
    const prior = loadLesson(`bpmf-0${n}`);
    const group = prior.groups[0];
    expect(prior.quizzes[0]?.items.length).toBeGreaterThan(0);
    expect(group.length).toBeGreaterThan(0);
    const validChars = new Set(prior.chars.map(({ char }) => char));
    const completed = [...new Set([...prior.quizzes[0].afterChars, ...group])];
    expect(completed.every(char => validChars.has(char))).toBe(true);
    progress.chars[prior.id] = Object.fromEntries(completed.map(char => [char, learned]));
    const stars = Array(pictureSlot + 1).fill(0) as number[];
    stars[0] = 3;
    if (n < 7) stars[pictureSlot] = 3;
    progress.quizStars[prior.id] = stars;
  }
  progress.chars[started.id] = { [started.chars[0].char]: learned };
  return progress;
}

test('實際答題由 39 升到 42 星，舊課仍可續玩、新課上鎖，低分重玩不降星', async ({ page }, info) => {
  await page.addInitScript(data => {
    if (sessionStorage.getItem('bpmf-threshold-fixture')) return;
    sessionStorage.setItem('bpmf-threshold-fixture', 'yes');
    localStorage.setItem('bpmf-progress', JSON.stringify(data));
  }, previousProgress());
  await page.goto('./');
  await page.getByTestId('btn-settings').tap();
  await page.getByTestId('setting-voice').tap();
  const goHome = () => page.getByRole('button', { name: '回首頁', exact: true }).tap();
  await goHome();
  const card = (id: string) => page.getByTestId('lesson-card').and(page.locator(`[data-lesson="${id}"]`));
  const checkHome = async (stars: number, locked: boolean) => {
    await expect(page.getByTestId('home-quiz-stars')).toContainText(`${stars} 顆星`);
    await expect(card(started.id)).toHaveAttribute('data-support-locked', 'false');
    await expect(card(unseenId)).toHaveAttribute('data-support-locked', String(locked));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  };
  const read = () => page.evaluate(({ lessonId, startedId, symbol, slot }) => {
    const save: Progress = JSON.parse(localStorage.getItem('bpmf-progress') || '{}');
    return {
      picture: save.quizStars?.[lessonId]?.[slot] ?? 0,
      played: save.chars?.[startedId]?.[symbol]?.writeCount,
      misses: save.quizMistakes?.filter(m => m.lessonId === lessonId && m.quizIndex === slot).length ?? 0,
    };
  }, { lessonId: lesson.id, startedId: started.id, symbol: started.chars[0].char, slot: pictureSlot });
  await checkHome(39, false);
  await card(lesson.id).tap();

  const quiz = page.getByTestId('picquiz-station').first();
  const next = page.getByTestId('btn-picquiz-next');
  const options = page.getByTestId('picquiz-option');
  const group = lesson.groups[0];
  const run = async (mistake: boolean) => {
    await quiz.tap();
    const seen = new Set<string>();
    for (let n=0; n<group.length*2; n++) {
      const target = await pictureTarget(page, lesson);
      expect(seen.has(target.key)).toBe(false); seen.add(target.key);
      await expect(next).toBeDisabled();
      if(mistake && n===0){
        await options.and(page.locator(`[data-char]:not([data-char="${target.char}"])`)).first().tap();
        await expect(next).toBeDisabled();
      }
      await options.and(page.locator(`[data-char="${target.char}"]`)).tap();
      await expect(next).toBeEnabled();
      await next.tap();
    }
    expect(seen.size).toBe(group.length*2);
    await returnPictureResult(page,lesson.id,mistake?2:3);
    await expect(page.locator('.clay-map-stars')).toHaveAttribute('aria-label', '本課已得 6 顆星');
  };

  await run(false);
  expect(await read()).toEqual({ picture: 3, played: 1, misses: 0 });
  await goHome();
  await checkHome(42, true);
  await card(started.id).tap();
  await expect(page.getByTestId('station').first()).toHaveAttribute('data-state', 'learned');
  await goHome();
  await card(unseenId).tap();
  const panel = page.getByTestId('support-panel');
  await expect(panel).toBeVisible();
  await page.screenshot({ path: info.outputPath('42-stars-lock.png'), animations: 'disabled' });
  await panel.getByRole('button', { name: '返回', exact: true }).tap();
  await expect(panel).toHaveCount(0);

  await card(lesson.id).tap();
  await run(true);
  expect(await read()).toEqual({ picture: 3, played: 1, misses: 1 });
  await goHome();
  await page.reload();
  await checkHome(42, true);
  expect(await read()).toEqual({ picture: 3, played: 1, misses: 1 });
});

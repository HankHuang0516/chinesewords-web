import { expect, test, type Page } from '@playwright/test';

async function seed(page: Page, complete: boolean) {
  await page.addInitScript((complete) => {
    // The missing symbol exists under another lesson and so does not satisfy
    // this group's prerequisite. No score is preloaded.
    const record = { learnedAt: '2026-12-21T00:00:00Z', writeCount: 1, mistakes: 0 };
    localStorage.setItem('bpmf-progress', JSON.stringify({
      version: 1,
      chars: {
        'bpmf-08': Object.fromEntries((complete ? ['ㄛ','ㄞ','ㄡ','ㄑ'] : ['ㄛ','ㄞ','ㄡ']).map(c => [c, record])),
        'bpmf-07': { ㄑ: record },
      },
      quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0,
    }));
    localStorage.setItem('bpmf-voice-note-seen', '1');
  }, complete);
}
for (const { route, panel, station, answers } of [
  { route: 'quiz', panel: 'locked-quiz', station: 'quiz-station', answers: 'tile' },
  { route: 'picquiz', panel: 'locked-picquiz', station: 'picquiz-station', answers: 'picquiz-option' },
]) {
  test('BPMF ' + route + ' direct entry remains closed with one local prerequisite missing', async ({ page }) => {
    await seed(page, false);
    await page.goto('./#/lesson/bpmf-08/' + route + '/0');
    await expect(page.getByTestId(panel)).toBeVisible();
    await expect(page.getByTestId(answers)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: '回地圖', exact: true }).click();
    await expect(page).toHaveURL(/#\/lesson\/bpmf-08$/);
    await expect(page.getByTestId(station).first()).toHaveAttribute('data-state', 'locked');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bpmf-progress')!));
    expect(saved.quizStars).toEqual({});
    expect(saved.quizMistakes).toEqual([]);
  });
  test('BPMF ' + route + ' direct entry allows all local prerequisites and does not write a score on return', async ({ page }) => {
    await seed(page, true);
    await page.goto('./#/lesson/bpmf-08/' + route + '/0');
    await expect(page.getByTestId(answers).first()).toBeVisible();
    await expect(page.getByTestId(panel)).toHaveCount(0);
    await page.getByRole('button', { name: route === 'quiz' ? '回地圖' : '回上一步', exact: true }).first().click();
    await expect(page).toHaveURL(/#\/lesson\/bpmf-08$/);
    await expect(page.getByTestId(station).first()).not.toHaveAttribute('data-state', 'locked');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bpmf-progress')!));
    expect(saved.quizStars).toEqual({});
    expect(saved.quizMistakes).toEqual([]);
  });
}

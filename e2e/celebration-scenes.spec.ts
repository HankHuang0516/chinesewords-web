import { unlockQuizzesForTest } from './story-progress-fixture';
import { unlockStoriesForTest } from './story-progress-fixture';
import { expect, test, type Page } from '@playwright/test';

async function stubSound(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(window,'AudioContext',{ configurable:true,value:class {
      state = 'running'; currentTime = 0; destination = {};
      resume() { return Promise.resolve(); }
      createGain() { return { gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){} }; }
      createOscillator() { return {
        frequency:{value:0}, connect: () => ({connect(){}}), disconnect(){}, stop(){},
        start(){ const el = document.documentElement; el.dataset.notesPlayed = String(Number(el.dataset.notesPlayed || 0) + 1); }
      };}
    }});
  });
}

test('答對吉祥物歡呼，結算可再玩，已得星星保留', async ({page}) => {
  await unlockQuizzesForTest(page, 'k1-01');
  await stubSound(page);
  await page.goto('./#/lesson/k1-01/quiz/0');
  for (let i=0; i<5; i++){
    const slot=page.getByTestId('slot');
    const answer=await slot.getAttribute('data-expected');
    await page.locator(`[data-testid="tile"][data-char="${answer}"]`).click();
    await slot.click();
    await expect(page.locator('.quiz-answer-celebration .mascot-cheer')).toBeVisible();
    const board = page.getByTestId('quiz-celebration-board').locator('img');
    await expect(board).toBeInViewport({ratio:1});
    await expect.poll(() => board.evaluate((n: HTMLImageElement) => n.naturalWidth)).toBeGreaterThan(0);
    const between = await board.evaluate(img => {
      const b = img.getBoundingClientRect();
      const flow = img.closest('.quiz-body')!;
      const tray = flow.querySelector('.tray')!.getBoundingClientRect();
      const slots = flow.querySelector('.slots')!.getBoundingClientRect();
      return b.top >= slots.bottom - 1 && b.bottom <= tray.top + 1;
    });
    expect(between).toBe(true);
    await expect(page.getByTestId('btn-next')).toBeInViewport({ratio:1});
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
  await expect(page.getByTestId('hearts')).toHaveCount(1);
  const podium = page.getByTestId('quiz-podium').locator('.quiz-podium-base > img');
  await expect(podium).toBeInViewport({ratio:1});
  await expect.poll(() => podium.evaluate((n: HTMLImageElement) => n.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('button',{name:'再玩一次'})).toBeInViewport({ratio:1});
  await expect(page.locator('html')).toHaveAttribute('data-notes-played','4');
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars','3');
  await page.getByRole('button',{name:'再玩一次'}).click();
  await expect(page.getByTestId('quiz-progress')).toContainText('第 1 題');
  await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts','5');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chinesewords-progress')!).quizStars['k1-01'][0])).toBe(3);
});

test('故事讀完才有獎盃場景，返回保留最後一頁', async ({page}) => {
  await stubSound(page);
  await page.emulateMedia({reducedMotion:'reduce'});
  await unlockStoriesForTest(page, 'k1-01');
  await page.goto('./#/lesson/k1-01/story');
  for(let i=0;i<4;i++) await page.getByTestId('btn-next-page').click();
  await page.getByTestId('btn-course-complete').click();
  await expect(page.getByTestId('course-finished')).toBeVisible();
  await expect(page.getByAltText('金色星星獎盃')).toBeVisible();
  await expect(page.getByTestId('screen-bg')).toHaveAttribute('data-bg-id',/^bg\/complete-/);
  await expect(page.locator('html')).toHaveAttribute('data-notes-played','4');
  await expect(page.getByRole('button',{name:'下一課'})).toBeInViewport({ratio:1});
  await expect(page.locator('.course-award .mascot-reaction')).toHaveCSS('animation-name','sprout-fade');
  await page.getByRole('button',{name:'回故事書'}).click();
  await expect(page.getByTestId('story-page')).toHaveAttribute('data-page','4');
});

import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { unlockQuizzesForTest, unlockStoriesForTest } from './story-progress-fixture';
import { questionSequence } from '../src/data/question-sequence';

async function finishQuiz(page: Page) {
  for (let i = 0; i < 12; i++) {
    if (await page.getByTestId('quiz-finished').isVisible()) break;
    const slot = page.getByTestId('slot');
    const answer = await slot.getAttribute('data-expected');
    await page.locator(`[data-testid="tile"][data-char="${answer}"]`).first().click();
    await slot.click();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
}
const quizStation = (page: Page) => page.locator('[data-testid="quiz-station"][data-quiz-index="0"]');
async function start(page: Page) {
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto('./#/lesson/k1-01');
  await quizStation(page).click();
  await finishQuiz(page);
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars', '3');
  await page.getByTestId('btn-next-stage').click();
  await expect(page).toHaveURL(/\/char\//);
}
test('下一關後瀏覽器返回原小測驗，仍是原本三顆星完成畫面', async ({page}) => {
  await start(page);
  await page.goBack();
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars', '3');
});
// Known regression: https://github.com/HankHuang0516/qa-playbook/issues/170
test.skip('完成→下一關→瀏覽器返回兩次→從地圖新進小測驗，必須從第一題開始', async ({page}) => {
  await start(page);
  await page.goBack();
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await quizStation(page).click();
  await expect(page.getByTestId('quiz-finished').or(page.getByTestId('quiz-progress'))).toBeVisible();
  console.log('new entry finished=', await page.getByTestId('quiz-finished').isVisible());
  if (await page.getByTestId('quiz-finished').isVisible() && process.env.DOT151_SHOTS) await page.screenshot({path: process.env.DOT151_SHOTS + '/quiz-stale-' + page.viewportSize()?.width + '.png'});
  await expect(page.getByTestId('quiz-progress')).toContainText('第 1 題', {timeout:2500});
  await expect(page.getByTestId('quiz-finished')).toHaveCount(0);
  await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts','5');
  if (process.env.DOT151_SHOTS) await page.screenshot({path:process.env.DOT151_SHOTS + '/quiz-fresh-' + page.viewportSize()?.width + '.png'});
});
test('完成→下一關→直接回原完成→畫面回地圖→新進小測驗，從第一題開始', async ({page}) => {
  await start(page);
  await page.goBack();
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
  await page.getByRole('button',{name:'回地圖'}).click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await quizStation(page).click();
  await expect(page.getByTestId('quiz-progress')).toContainText('第 1 題');
});

const bankId = 'hanlin-g4-b-l01';
const bankStation = (page: Page) => page.getByTestId('quiz-bank-station');
async function startBank(page: Page) {
  const lesson = JSON.parse(readFileSync(`public/content/${bankId}.json`, 'utf8')) as Lesson;
  const bank = questionSequence(lesson.quizBank ?? [], i => `${i.stem}|${i.answer}`, i => i.stem);
  expect(bank.length).toBeGreaterThan(1);
  await unlockStoriesForTest(page, bankId);
  await page.goto(`./#/lesson/${bankId}`);
  await bankStation(page).click();
  for (const item of bank) {
    await expect(page.getByTestId('quiz-bank-stem')).toHaveText(item.stem);
    await page.getByTestId('quiz-bank-choice').filter({hasText:item.answer}).and(page.getByText(item.answer,{exact:true})).click();
    await page.getByTestId('btn-bank-next').click();
  }
  await expect(page.getByTestId('quiz-bank-finished')).toBeVisible();
  await page.getByTestId('btn-bank-next-stage').click();
  await expect(page).toHaveURL(/\/story$/);
}
test('題庫完成→下一關→瀏覽器返回原完成畫面', async ({page}) => {
  await startBank(page);
  await page.goBack();
  await expect(page.getByTestId('quiz-bank-finished')).toBeVisible();
});
// Known regression: https://github.com/HankHuang0516/qa-playbook/issues/170
test.skip('題庫完成→下一關→瀏覽器返回兩次→地圖新進題庫，必須從第一題開始', async ({page}) => {
  await startBank(page);
  await page.goBack();
  await expect(page.getByTestId('quiz-bank-finished')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(new RegExp('#/lesson/'+bankId+'$'));
  await bankStation(page).click();
  await expect(page.getByTestId('quiz-bank-finished').or(page.getByTestId('quiz-bank-progress'))).toBeVisible();
  console.log('new bank entry finished=', await page.getByTestId('quiz-bank-finished').isVisible());
  if (await page.getByTestId('quiz-bank-finished').isVisible() && process.env.DOT151_SHOTS) await page.screenshot({path:process.env.DOT151_SHOTS + '/bank-stale-' + page.viewportSize()?.width + '.png'});
  await expect(page.getByTestId('quiz-bank-progress')).toContainText('第 1 題',{timeout:2500});
  if (process.env.DOT151_SHOTS) await page.screenshot({path:process.env.DOT151_SHOTS + '/bank-fresh-' + page.viewportSize()?.width + '.png'});
});

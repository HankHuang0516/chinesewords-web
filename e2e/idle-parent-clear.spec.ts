import { expect, test, type Page } from '@playwright/test';

const lesson = process.env.QA_APP === 'bpmf' ? 'bpmf-01' : 'k1-00';
const storageKey = process.env.QA_APP === 'bpmf' ? 'bpmf-progress' : 'chinesewords-progress';
const before = [3, 2];

async function enterParent(page: Page) {
  const gate = page.getByTestId('btn-parent');
  await gate.scrollIntoViewIfNeeded();
  await gate.hover();
  await page.mouse.down();
  await expect(page.getByRole('heading', { name: /家長頁$/ })).toBeVisible();
  await page.mouse.up();
}

async function score(page: Page) {
  return await page.evaluate(([key, id]) => JSON.parse(localStorage.getItem(key) ?? '{}').quizStars?.[id] ?? [], [storageKey, lesson]);
}

test('清除學習進度須再確認；按不要及重整不掉星', async ({ page }) => {
  await page.addInitScript(([key, id]) => {
    if (localStorage.getItem(key) !== null) return;
    localStorage.setItem(key, JSON.stringify({ version: 1, chars: {}, quizStars: { [id]: [3, 2] }, quizMistakes: [], storyRead: {}, totalSeconds: 120 }));
  }, [storageKey, lesson]);
  await page.goto('./#/');
  await enterParent(page);
  expect(await score(page)).toEqual(before);
  await page.getByRole('button', { name: '清除進度', exact: true }).click();
  const confirmation = page.getByRole('alertdialog', { name: '確定清除進度嗎' });
  await expect(confirmation).toBeVisible();
  expect(await score(page)).toEqual(before);
  await confirmation.getByRole('button', { name: '不要', exact: true }).click();
  await expect(confirmation).toBeHidden();
  await page.reload();
  expect(await score(page)).toEqual(before);
});

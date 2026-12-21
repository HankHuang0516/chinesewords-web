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

const practicedAt = '2026-06-10T09:00:00.000Z';
const progressFixture = {
  version: 1,
  chars: { [lesson]: { '大': { learnedAt: practicedAt, writeCount: 2, mistakes: 1, lastPracticedAt: practicedAt } } },
  dictation: { [lesson]: { '大': { pending: true, attempts: 1, lastScore: 36, updatedAt: practicedAt } } },
  quizStars: { [lesson]: before },
  quizMistakes: [{ lessonId: lesson, quizIndex: 0, itemIndex: 0, chose: '小', at: practicedAt }],
  storyRead: { [lesson]: true },
  totalSeconds: 120,
  guidesSeen: { 'lesson-map-fixture': true },
  supporterConfirmed: true,
};

async function goToClearConfirmation(page: Page) {
  await page.addInitScript(({ key, progress }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(progress));
  }, { key: storageKey, progress: progressFixture });
  await page.goto('./#/');
  await enterParent(page);
  const confirmation = page.getByRole('alertdialog', { name: '確定清除進度嗎' });
  await page.getByRole('button', { name: '清除進度', exact: true }).click();
  await expect(confirmation).toBeVisible();
  return confirmation;
}

async function savedProgress(page: Page) {
  return await page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), storageKey);
}

test('家長確定清除後，學習紀錄全部重設且重整不復原', async ({ page }) => {
  test.skip(process.env.QA_APP === 'bpmf', '國小的逐字練習、默寫與故事紀錄');
  const confirmation = await goToClearConfirmation(page);
  const { totalSeconds, ...recordsBefore } = progressFixture;
  const savedBefore = await savedProgress(page);
  expect(savedBefore).toMatchObject(recordsBefore);
  expect(savedBefore.totalSeconds).toBeGreaterThanOrEqual(totalSeconds);
  await confirmation.getByTestId('btn-clear-confirm').click();
  await expect(confirmation).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { name: '家長頁' })).toBeVisible();
  const after = await savedProgress(page);
  expect(after.chars).toEqual({});
  expect(after.dictation).toEqual({});
  expect(after.quizStars).toEqual({});
  expect(after.quizMistakes).toEqual([]);
  expect(after.storyRead).toEqual({});
  expect(after.guidesSeen).toEqual({});
  expect(after.totalSeconds).toBeLessThan(totalSeconds);
  await expect(page.getByText('0 顆星', { exact: true }).first()).toBeVisible();
});

test('清除學習進度不能順便撤銷福利社，重整後仍維持', async ({ page }) => {
  test.skip(process.env.QA_APP === 'bpmf', '國小的福利社家長頁');
  const confirmation = await goToClearConfirmation(page);
  await expect(page.getByTestId('parent-support-status')).toBeVisible();
  await confirmation.getByTestId('btn-clear-confirm').click();
  await expect(confirmation).toBeHidden();
  expect(await score(page)).toEqual([]);
  await page.reload();
  await expect(page.getByTestId('parent-support-status')).toBeVisible({ timeout: 5000 });
  expect((await savedProgress(page)).supporterConfirmed).toBe(true);
});

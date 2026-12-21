import { expect, test, type Page } from '@playwright/test';

const seeded = {
  version: 1,
  chars: {},
  quizStars: { 'bpmf-01': [3] },
  storyRead: {},
  quizMistakes: [],
  totalSeconds: 95,
};
const replacement = { ...seeded, quizStars: { 'bpmf-01': [1] } };

async function openParent(page: Page) {
  await page.addInitScript((progress) => {
    if (!localStorage.getItem('bpmf-progress')) {
      localStorage.setItem('bpmf-progress', JSON.stringify(progress));
    }
  }, seeded);
  await page.goto('./#/parent');
}

async function openConfirmation(page: Page, kind: 'clear' | 'restore') {
  if (kind === 'clear') {
    await page.getByTestId('btn-clear-progress').tap();
  } else {
    await page.getByLabel('匯入進度').setInputFiles({
      name: 'candidate.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(replacement)),
    });
  }
  const confirm = page.getByTestId(kind === 'clear' ? 'btn-clear-confirm' : 'restore-confirm');
  await expect(confirm).toBeVisible();
  return confirm;
}

const storedStars = (page: Page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem('bpmf-progress') ?? '{}').quizStars ?? {});

for (const kind of ['clear', 'restore'] as const) {
  const label = kind === 'clear' ? '清除進度' : '確認匯入';
  for (const input of ['touch', 'mouse', 'keyboard'] as const) {
    test(`ㄅㄆㄇ家長頁${label}：${input} 第一下只取消，第二下才回首頁`, async ({ page }) => {
      await openParent(page);
      const confirm = await openConfirmation(page, kind);
      const back = page.getByRole('button', { name: '回首頁', exact: true });
      const pressBack = () => input === 'touch' ? back.tap()
        : input === 'mouse' ? back.click() : back.press('Enter');

      await pressBack();
      await expect(confirm).toHaveCount(0);
      await expect(page).toHaveURL(/#\/parent$/);
      expect(await storedStars(page)).toEqual(seeded.quizStars);

      await pressBack();
      await expect(page).toHaveURL(/#\/$/);
    });
  }

  test(`ㄅㄆㄇ家長頁${label}：框內明確確認仍照常套用`, async ({ page }) => {
    await openParent(page);
    const confirm = await openConfirmation(page, kind);
    const apply = kind === 'clear' ? confirm : confirm.getByRole('button', { name: '確認匯入', exact: true });
    await apply.tap();
    await expect(confirm).toHaveCount(0);
    await expect(page).toHaveURL(/#\/parent$/);
    await expect.poll(() => storedStars(page)).toEqual(kind === 'clear' ? {} : replacement.quizStars);
  });
}

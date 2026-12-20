import { expect, test } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';

test('未作答的測驗句，無障礙名稱用空格取代待填字', async ({page},info) => {
  const id='hanlin-g3-a-l01';
  await unlockQuizzesForTest(page,id);
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-settings', JSON.stringify({version:1,voice:false}));
    localStorage.setItem('chinesewords-voice-note-seen','1');
  });
  await page.goto('./#/lesson/'+id+'/quiz/0');
  await expect(page.getByTestId('quiz-progress')).toContainText('第 1 題');
  const stem=page.locator('.quiz-sentence');
  await expect(stem.getByTestId('slot')).toHaveAttribute('data-expected', '待');
  const snapshot=await stem.ariaSnapshot();
  const label=await stem.getAttribute('aria-label');
  console.log(info.project.name, 'aria-label:',label,'snapshot lines:',snapshot.split('\n').slice(0,4).join(' | '));
  expect.soft(snapshot).not.toContain('校門口待了');
  expect.soft(label).not.toContain('校門口待了');
  expect.soft(label).toMatch(/校門口[＿_空白格 ]+了/);
  await expect(stem.getByRole('img', {name:/生活情境：放學後我在校門口空格了五分鐘/})).toBeVisible();
  await page.locator('[data-testid="tile"][data-char="待"]').click();
  await stem.getByTestId('slot').click();
  await expect(stem).toHaveAttribute('aria-label', '句子：放學後我在校門口待了五分鐘。');
  await expect(page.getByTestId('btn-next')).toBeEnabled();
});

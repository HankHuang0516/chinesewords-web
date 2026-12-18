import { expect, test } from '@playwright/test';

test('測驗五次答錯停止；重來回第一題；舊星星不變而錯題保留', async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem('bpmf-progress', JSON.stringify({
    version: 1, totalSeconds: 0, quizStars: { 'bpmf-01': [3] },
    chars: { 'bpmf-01': Object.fromEntries(['ㄅ','ㄆ','ㄇ'].map(char => [char, { learnedAt: '2026-12-18T00:00:00Z', writeCount: 1, mistakes: 0 }])) },
    quizMistakes: [], storyRead: {},
  })));
  await page.goto('./#/lesson/bpmf-01');
  await page.getByTestId('quiz-station').first().click();
  const getProgress = () => page.evaluate(() => JSON.parse(localStorage.getItem('bpmf-progress')!));
  const slot = page.getByTestId('slot');
  await expect(slot).toBeVisible();
  const right = await slot.getAttribute('data-expected');
  const wrong = page.locator(`[data-testid="tile"]:not([data-char="${right}"])`).first();
  for (let i = 4; i >= 0; i--) {
    await slot.scrollIntoViewIfNeeded();
    await wrong.scrollIntoViewIfNeeded();
    const a = (await wrong.boundingBox())!, b = (await slot.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts', String(i));
  }
  const panel = page.getByTestId('quiz-exhausted');
  await expect(panel).toBeVisible({ timeout: 2000 });
  await expect(panel).toContainText('心用完了，沒關係！再挑戰一次');
  await expect(page.getByTestId('tile')).toHaveCount(0);
  await expect(page.getByTestId('btn-next')).toHaveCount(0);
  await expect(page.getByTestId('quiz-stars')).toHaveCount(0);
  expect((await getProgress()).quizStars).toEqual({ 'bpmf-01': [3] });
  expect((await getProgress()).quizMistakes).toHaveLength(5);
  for (const button of await panel.getByRole('button').all()) {
    expect(Math.min((await button.boundingBox())!.height, (await button.boundingBox())!.width)).toBeGreaterThanOrEqual(56);
  }
  if (process.env.CL_HART_SHOTS && ['ipad','mobile'].includes(info.project.name)) {
    await page.screenshot({ path: `${process.env.CL_HART_SHOTS}/${info.project.name}.png` });
  }
  await panel.getByRole('button', { name: '再挑戰一次' }).click();
  await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts', '5');
  await expect(page.getByTestId('quiz-progress')).toContainText('第 1 題');
  await expect(page.getByTestId('tile').first()).toBeEnabled();
  expect((await getProgress()).quizMistakes).toHaveLength(5);
  await page.getByRole('button', { name: '回地圖' }).click();
  await expect(page).toHaveURL(/#\/lesson\/bpmf-01$/);
});

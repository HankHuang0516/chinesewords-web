import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('測驗五次答錯停止；重來回第一題；舊星星不變而錯題保留', async ({ page }, info) => {
  const group = JSON.parse(readFileSync('public/content/k1-00.json', 'utf8')).groups[0] as string[];
  await page.addInitScript((group) => localStorage.setItem('chinesewords-progress', JSON.stringify({
    version: 1, quizStars: { 'k1-00': [3, 2] },
    chars: { 'k1-00': Object.fromEntries(group.map(char => [char, {learnedAt:'2026-12-14', writeCount:1, mistakes:0, lastPracticedAt:'2026-12-14'}])) },
  })), group);
  await page.goto('./#/lesson/k1-00/quiz/0');
  const getProgress = () => page.evaluate(() => JSON.parse(localStorage.getItem('chinesewords-progress')!));
  const slot = page.getByTestId('slot');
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
  expect((await getProgress()).quizStars).toEqual({ 'k1-00': [3, 2] });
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
  await expect(page).toHaveURL(/#\/lesson\/k1-00$/);
});

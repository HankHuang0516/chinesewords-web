import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test } from '@playwright/test';

test('結算首屏完整顯示兩個按鈕，重玩保留已得星星', async ({page}) => {
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto('./#/lesson/k1-01/quiz/0');
  for (let i=0; i<5; i++){
    const slot=page.getByTestId('slot');
    const answer=await slot.getAttribute('data-expected');
    await page.locator(`[data-testid="tile"][data-char="${answer}"]`).click();
    await slot.click();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-finished')).toBeVisible();
  await expect(page.getByTestId('hearts')).toHaveCount(1);
  const replay = page.getByRole('button', { name: '再玩一次' });
  const map = page.getByTestId('btn-next-stage'); // 看板 #982：右邊主要位置改下一關
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: test.info().outputPath('result-first-screen.png'), animations: 'disabled' });
  const footprint = await page.evaluate(() => {
    const controls = Array.from(document.querySelectorAll<HTMLButtonElement>('.quiz-result-controls button'));
    const bounds = controls.map(button => {
      const r = button.getBoundingClientRect();
      return { top:r.top, bottom:r.bottom, left:r.left, right:r.right, height:r.height,
        clearCenter: button.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)) };
    });
    return { bounds, width:innerWidth, height:innerHeight, scroll:scrollY, overflow:document.documentElement.scrollWidth-innerWidth };
  });
  expect(footprint.bounds).toHaveLength(2);
  expect(footprint.scroll).toBe(0);
  expect(footprint.overflow).toBeLessThanOrEqual(1);
  for (const [i, b] of footprint.bounds.entries()) {
    expect(b.bottom, `結算按鈕 ${i + 1} 必須完整出現在首屏`).toBeLessThanOrEqual(footprint.height);
    expect(b.top).toBeGreaterThanOrEqual(0);
    expect(b.left).toBeGreaterThanOrEqual(0);
    expect(b.right).toBeLessThanOrEqual(footprint.width);
    expect(b.height).toBeGreaterThanOrEqual(56);
    expect(b.clearCenter).toBe(true);
  }
  await expect(map).toBeEnabled();
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars','3');
  await replay.click();
  await expect(page.getByTestId('quiz-progress')).toContainText('第 1 題');
  await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts','5');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chinesewords-progress')!).quizStars['k1-01'][0])).toBe(3);
});

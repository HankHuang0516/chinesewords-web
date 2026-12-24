import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { expect, test, type Page } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';
const char = './#/lesson/k1-01/char/%E6%8B%8D';
async function drop(page: Page, letter: string, index = 0) {
  const tile = page.getByTestId('tile').and(page.locator(`[data-char="${letter}"]`)).first();
  const from = (await tile.boundingBox())!;
  const to = (await page.getByTestId('slot').nth(index).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {steps: 8});
  await page.mouse.up();
}
test('拼錯的卡回到原位，同一個格子錯兩次才提示', async ({ page }, info) => {
  await page.goto(`${char}/word`);
  const tile = page.getByRole('button', {name: '字卡 手'});
  const before = await tile.boundingBox();
  await tile.evaluate(node => {
    const tile = node as HTMLElement;
    // Record the brief state even if the runner polls after the animation ends.
    let last = '';
    const observer = new MutationObserver(() => {
      const now = tile.classList.contains('tile-shake')
        ? (tile.classList.contains('tile-shake-alternate') ? 'b' : 'a') : '';
      if (now && now !== last)
        tile.dataset.testShakes = String(Number(tile.dataset.testShakes ?? 0) + 1);
      last = now;
    });
    observer.observe(tile, { attributes: true, attributeFilter: ['class'] });
  });
  await drop(page, '手');
  await expect(tile).toHaveAttribute('data-test-shakes', '1');
  await expect(page.getByTestId('slot').first()).toHaveAttribute('data-filled','false');
  await expect(page.locator('[data-hint=true]')).toHaveCount(0);
  await drop(page, '手');
  await expect(page.locator('[data-hint=true]')).toHaveAttribute('data-char','拍');
  await expect(tile).toHaveAttribute('data-test-shakes', '2');
  if (process.env.PRACTICE_CAPTURE && info.project.name !== 'webkit-ipad') await page.screenshot({path: `${process.env.PRACTICE_CAPTURE}/${info.project.name}-word-wrong.png`});
  await expect(tile).not.toHaveClass(/tile-shake/);
  const after = await tile.boundingBox();
  expect(after).toEqual(before);
});
test('拼句的空格不顯示淡色答案', async ({ page }) => {
  await page.goto(`${char}/sentence`);
  await page.getByTestId('btn-scatter').click();
  await expect(page.getByTestId('slot').first()).toBeVisible();
  await expect(page.getByTestId('slot').first()).toBeEmpty();
});
test('小測驗答錯有文字', async ({ page }, info) => {
  await unlockStoriesForTest(page, 'k1-00');
  await page.goto('./#/lesson/k1-00/quiz/0');
  const slot = page.getByTestId('slot');
  const correct = await slot.getAttribute('data-expected');
  const wrong = (await page.getByTestId('tile').and(page.locator(`:not([data-char="${correct}"])`)).first().getAttribute('data-char'))!;
  await drop(page, wrong);
  await expect(page.getByTestId('quiz-answer-feedback')).toHaveText('差一點，再想想看！');
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  if (process.env.PRACTICE_CAPTURE && info.project.name !== 'webkit-ipad') await page.screenshot({path: `${process.env.PRACTICE_CAPTURE}/${info.project.name}-quiz-wrong.png`});
  await drop(page, correct!);
  await expect(page.getByTestId('quiz-answer-feedback')).toHaveCount(0);
  await expect(page.getByTestId('btn-next')).toBeEnabled();
});
test('十一、十二、二十三的黏土計數插圖不相同', async ({ page }) => {
  // Exercise a compound number without altering the current approved lesson JSON.
  await page.route('**/content/k1-00.json', async route => {
    const lesson = JSON.parse(readFileSync('public/content/k1-00.json','utf8')) as Lesson;
    const three = lesson.chars.find(c => c.char === '三')!;
    three.words[0] = { w: '二十三', ruby: [{c:'二',z:'ㄦˋ'},{c:'十',z:'ㄕˊ'},{c:'三',z:'ㄙㄢ'}] };
    await route.fulfill({ json: lesson });
  });
  for (const [letter, count] of [['一',11], ['二',12], ['三',23]] as const) {
    await page.goto(`./#/lesson/k1-00/char/${encodeURIComponent(letter)}/word`);
    if (letter === '一') {
      await expect(page.getByTestId('slot').first()).toHaveAttribute('data-expected', '一');
      await drop(page, '一');
      await drop(page, '個', 1);
      await page.getByTestId('btn-next').click();
    }
    const art = page.getByRole('img', {name: `計數圖，共 ${count} 顆星星`});
    await expect(art).toBeVisible();
    await expect(art.locator('img')).toHaveCount(count);
  }
});

test('量詞個顯示輕聲，個子的個維持四聲', async ({ page }) => {
  await unlockStoriesForTest(page, 'k1-00');
  await page.goto('./#/lesson/k1-00/quiz/0');
  // 看板 #906：小測驗注音默認隱藏，讀屏標籤也不洩注音；選錯後才浮現輕聲標籤。
  await expect(page.getByLabel('個 ˙ㄍㄜ', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('個', { exact: true })).toBeVisible();
  await drop(page, '一');
  await expect(page.getByLabel('個 ˙ㄍㄜ', { exact: true })).toBeVisible();
  // 答錯後測驗進行中，離開會跳確認框；接受後才跳拼詞頁。
  page.once('dialog', (dialog) => dialog.accept());
  await page.goto(`./#/lesson/k1-04/char/${encodeURIComponent('子')}/word`);
  await expect(page.getByTestId('slot').first()).toHaveAttribute('data-expected', '個');
  // 看板 #980：拼詞注音默認隱藏，讀屏標籤也不洩注音；選錯後才浮現四聲標籤。
  await expect(page.getByLabel('個 ㄍㄜˋ', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('個', { exact: true })).toBeVisible();
  await drop(page, '子');
  await expect(page.getByLabel('個 ㄍㄜˋ', { exact: true })).toBeVisible();
});

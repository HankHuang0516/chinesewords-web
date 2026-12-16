import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { drawOnDictationBoard, writeCharacter } from './write-character';

const lesson = JSON.parse(readFileSync('public/content/k1-00.json', 'utf-8')) as Lesson;
const san = lesson.chars.find((c) => c.char === '三')!;

async function dragTileToSlot(page: Page, char: string, slotIndex: number) {
  const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first();
  const slot = page.locator(`[data-testid="slot"][data-index="${slotIndex}"]`);
  const tb = (await tile.boundingBox())!;
  const sb = (await slot.boundingBox())!;
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(slot).toHaveAttribute('data-filled', 'true');
}

// 白紙默寫（#100）：寫字後無提示默寫、白卷 <60 隔一關重現、寫對 >=80 過關、佇列存檔
test('三：白卷交卷重現提示，隔拼詞一關再默寫，寫對過關', async ({ page }) => {
  await page.goto(`./#/lesson/k1-00/char/${encodeURIComponent('三')}/stroke`);
  await writeCharacter(page, san);
  await page.locator('[data-testid="btn-next"]').click();

  // 白紙：無提示字標題、交卷鈕清楚、可白卷交卷
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  await expect(page.getByRole('heading', { name: '白紙默寫' })).toBeVisible();
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('dictation-score')).toContainText('相似度 0%');
  await expect(page.getByTestId('dictation-again')).toBeVisible();
  await expect(page.getByTestId('dictation-weak-stroke')).toHaveCount(3);

  // 佇列已存檔（同字一筆、pending）
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('chinesewords-progress') ?? '{}'),
  );
  expect(saved.dictation['k1-00']['三'].pending).toBe(true);
  expect(saved.dictation['k1-00']['三'].attempts).toBe(1);

  // 下一關是拼詞（三個），拼完按下一步 → 默寫重現
  await page.getByTestId('btn-dictation-next').click();
  await dragTileToSlot(page, '三', 0);
  await dragTileToSlot(page, '個', 1);
  await page.locator('[data-testid="btn-next"]').click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  await expect(page.getByText('再想一想剛剛學的字')).toBeVisible();

  // 這次寫對：>=80、無重現提示、佇列清除
  await drawOnDictationBoard(page, san);
  await page.getByTestId('btn-dictation-submit').click();
  const scoreText = await page.getByTestId('dictation-score').textContent();
  const score = Number(/相似度 (\d+)%/.exec(scoreText ?? '')?.[1]);
  expect(score).toBeGreaterThanOrEqual(80);
  await expect(page.getByTestId('dictation-again')).toHaveCount(0);
  const saved2 = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('chinesewords-progress') ?? '{}'),
  );
  expect(saved2.dictation['k1-00']['三'].pending).toBe(false);
  expect(saved2.dictation['k1-00']['三'].attempts).toBe(2);

  // 自己按下一關進第二個拼詞（十三）
  await page.getByTestId('btn-dictation-next').click();
  await expect(page.locator('[data-testid="slot"]')).toHaveCount(2);
});

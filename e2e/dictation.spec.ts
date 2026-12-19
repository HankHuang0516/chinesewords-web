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

// 白紙默寫語音提示（#113）：進場自動播隨機版前綴+字音、重聽鈕、畫面無答案字
test('默寫語音提示自動播放、重聽可用、畫面不顯示答案', async ({ page }) => {
  await page.addInitScript(() => {
    const plays: { src: string; duration: number }[] = [];
    (window as unknown as { __plays: typeof plays }).__plays = plays;
    const orig = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const el = this as HTMLAudioElement;
      const record = () => plays.push({ src: el.src.slice(0, 40), duration: el.duration });
      if (Number.isFinite(el.duration) && el.duration > 0) record();
      else el.addEventListener('loadedmetadata', record, { once: true });
      return orig.call(this);
    };
  });
  await page.goto(`./#/lesson/k1-00/char/${encodeURIComponent('三')}/stroke`);
  await writeCharacter(page, san);
  await page.locator('[data-testid="btn-next"]').click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();

  // 畫面不顯示答案字（提示文案不含「三」）
  await expect(page.locator('.dictation-prompt')).not.toContainText('三');
  const variant = await page.locator('.dictation-screen').getAttribute('data-prompt-variant');
  expect(['0', '1']).toContain(variant);

  // 自動播放：前綴音檔實際播放（blob 解碼、duration>0），接著字音
  await page.waitForFunction(
    () =>
      (window as unknown as { __plays: { duration: number }[] }).__plays.some(
        (p) => p.duration > 0.5,
      ),
    undefined,
    { timeout: 8000 },
  );
  const plays = await page.evaluate(
    () => (window as unknown as { __plays: { src: string; duration: number }[] }).__plays,
  );
  expect(plays.some((p) => p.duration > 0.5)).toBe(true);

  // 重聽鈕：再播一次
  const before = plays.length;
  await page.getByTestId('btn-dictation-replay').click();
  await page.waitForFunction(
    (n) => (window as unknown as { __plays: unknown[] }).__plays.length > n,
    before,
    { timeout: 8000 },
  );
});

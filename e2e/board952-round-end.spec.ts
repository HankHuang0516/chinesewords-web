import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { drawOnDictationBoard } from './write-character';

// 看板 #952 第 5 次退回迴歸：最後一字交卷卡「載入中…」不進結算。
// onResult 把 cursor 推到 queue.length 後 writing 畫面 queue[cursor] 為
// undefined 顯示載入中、DictationRecall 被卸載 onNext 永不呼叫。
const lesson = JSON.parse(readFileSync('public/content/k1-00.json', 'utf-8')) as Lesson;
const yi = lesson.chars.find((c) => c.char === '一')!;

async function seedSession(page: Page, queue: string[]) {
  const records = Object.fromEntries(queue.map((char) => [char, {
    char, lessonId: 'k1-00', first: null, best: null, rewrites: 0, done: false,
  }]));
  await page.addInitScript((session) => {
    localStorage.setItem('chinesewords-exam-review-session', JSON.stringify(session));
  }, {
    publisher: 'kangxuan', grade: 1, term: '上', exam: 'final',
    range: { from: 1, to: 12 }, seed: 952, round: 1,
    queue, cursor: 0, records, finished: false,
    startedAt: '2026-12-24T00:00:00.000Z',
  });
  await page.goto('./#/exam-review');
  await page.getByTestId('exam-resume').click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
}

/** 在角落畫一小筆：交得出去、但分數很低（12/25 起沒寫不能交卷）。 */
async function scribble(page: Page) {
  const board = (await page.getByTestId('dictation-board').boundingBox())!;
  await page.mouse.move(board.x + board.width * 0.05, board.y + board.height * 0.95);
  await page.mouse.down();
  await page.mouse.move(board.x + board.width * 0.12, board.y + board.height * 0.88, { steps: 3 });
  await page.mouse.up();
}

test('#952 最後一字交卷（有未過）不重整進輪次結算', async ({ page }) => {
  await seedSession(page, ['一', '二']);
  await scribble(page);
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('dictation-again')).toHaveText('下一輪再寫一次');
  await page.getByTestId('btn-dictation-next').click();
  await expect(page.getByTestId('exam-progress')).toContainText('第 2 個字，共 2 個');
  // 最後一個字：看完結果按「看結果」→ 結算，不卡載入中
  await scribble(page);
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('btn-dictation-next')).toHaveText('看結果');
  await page.getByTestId('btn-dictation-next').click();
  await expect(page.getByTestId('exam-round-end')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByText('載入中…')).toHaveCount(0);
  await expect(page.getByTestId('exam-next-round')).toBeVisible();
  // 12/25：「二 0」「三 18」國字接數字，看起來連成一串 → 分數後面寫「分」
  const chips = page.locator('.exam-chips.center .exam-chip');
  await expect(chips).toHaveCount(2);
  for (const chip of await chips.all()) await expect(chip).toHaveText(/^[一二][ㄅ-ㄩˊˇˋ˙]*\d+ 分$/); // 看板卡 1532：字格加直式注音
});

test('#952 最後一字交卷（全部過）進結算並有看成績單入口', async ({ page }) => {
  await seedSession(page, ['一']);
  await drawOnDictationBoard(page, yi);
  await page.getByTestId('btn-dictation-submit').click();
  await page.getByTestId('btn-dictation-next').click();
  await expect(page.getByTestId('exam-round-end')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByText('載入中…')).toHaveCount(0);
  await expect(page.getByTestId('exam-to-report')).toBeVisible();
});

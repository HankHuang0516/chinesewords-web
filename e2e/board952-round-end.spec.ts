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

test('#952 最後一字交卷（有未過）不重整直接進輪次結算', async ({ page }) => {
  await seedSession(page, ['一', '二']);
  // 第一字白卷交卷（0 分未過）
  await page.getByTestId('btn-dictation-submit').click();
  const next = page.getByTestId('btn-dictation-next');
  if (await next.isVisible().catch(() => false)) await next.click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  await expect(page.getByTestId('exam-progress')).toContainText('進度 1/2');
  // 最後一字白卷交卷 → 直接結算，不卡載入中
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('exam-round-end')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByText('載入中…')).toHaveCount(0);
  await expect(page.getByTestId('exam-next-round')).toBeVisible();
});

test('#952 最後一字交卷（全部過）進結算並有看成績單入口', async ({ page }) => {
  await seedSession(page, ['一']);
  await drawOnDictationBoard(page, yi);
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('exam-round-end')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByText('載入中…')).toHaveCount(0);
  await expect(page.getByTestId('exam-to-report')).toBeVisible();
});

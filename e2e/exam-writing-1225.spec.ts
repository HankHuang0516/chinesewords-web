import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { drawOnDictationBoard } from './write-character';

// 12/25：總複習什麼都沒寫就交卷，會直接換下一題算 0 分，畫面看起來跟上一題一樣，連按就整輪 0 分；
// 進度又捲在畫面外，孩子不知道換題了。寫了交卷也看不到結果（一交卷就換題）。
const lesson = JSON.parse(readFileSync('public/content/k1-00.json', 'utf8')) as Lesson;
const queue = ['一', '二', '三'];
const charOf = (c: string) => lesson.chars.find((x) => x.char === c)!;

async function openWriting(page: Page, zhuyinHint = false) {
  await page.addInitScript(({ q, zhuyinHint }) => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('chinesewords-exam-review-session', JSON.stringify({
      publisher: 'kangxuan', grade: 1, term: '上', exam: 'final', range: { from: 0, to: 6 }, seed: 1, zhuyinHint, round: 1, queue: q, cursor: 0,
      records: Object.fromEntries(q.map((char) => [char, { char, lessonId: 'k1-00', first: null, best: null, rewrites: 0, done: false }])),
      finished: false, startedAt: '2026-12-25T00:00:00.000Z',
    }));
  }, { q: queue, zhuyinHint });
  await page.goto('./#/exam-review');
  await page.getByTestId('exam-start').scrollIntoViewIfNeeded();   // 從選範圍頁的下面進去，才會重現「進度捲在畫面外」
  await page.getByTestId('exam-resume').evaluate((el: HTMLElement) => el.click());
  await expect(page.getByTestId('dictation-board')).toBeVisible();
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('chinesewords-progress')!).examSession as { cursor: number; records: Record<string, { first: number | null }> });

for (const [width, height] of [[360, 640], [390, 844], [1280, 800]]) {
  test(`總複習 ${width}×${height}：沒寫就交卷留在同一題並提醒，連按也不扣分`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openWriting(page);
    const prompt = await page.locator('.dictation-prompt').textContent();
    for (let i = 0; i < 4; i++) {
      if (await page.getByTestId('btn-dictation-submit').count()) await page.getByTestId('btn-dictation-submit').click();
    }
    const state = await saved(page);
    expect([state.cursor, state.records['一'].first], '沒寫就交卷：第幾題、第一題的分數').toEqual([0, null]);
    await expect(page.locator('.dictation-prompt')).toHaveText('還沒寫字喔！先寫寫看，記得多少寫多少。');
    await expect(page.getByTestId('dictation-score')).toHaveCount(0);
    await expect(page.getByTestId('exam-round-end')).toHaveCount(0);
    await expect(page.getByTestId('btn-dictation-submit')).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('exam-progress')).toBeInViewport({ ratio: 1 });
    expect(prompt).toBe('聽聲音，把字寫在白紙上。');
  });

  test(`總複習 ${width}×${height}：寫了先看到結果，再換題；換題後進度在畫面最上面`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openWriting(page);
    const progress = page.getByTestId('exam-progress');
    await expect(progress).toBeInViewport({ ratio: 1 });
    await expect(progress).toContainText('第 1 個字，共 3 個');
    await drawOnDictationBoard(page, charOf('一'));
    await page.getByTestId('btn-dictation-submit').click();
    await expect(page.getByTestId('dictation-score')).toBeVisible();
    expect((await saved(page)).cursor).toBe(1);   // 分數已經存好，這時重新整理也不會重寫
    await page.getByTestId('btn-dictation-next').click();
    await expect(progress).toContainText('第 2 個字，共 3 個');
    await expect(progress).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.dictation-ink')).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}

test('看完結果沒按下一個字就返回：繼續上次進度從下一個字開始，不用重寫', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openWriting(page);
  await drawOnDictationBoard(page, charOf('一'));
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('dictation-score')).toBeVisible();
  await page.getByTestId('btn-dictation-back').click();
  await expect(page.getByTestId('exam-resume')).toContainText('寫到 1/3');
  await page.getByTestId('exam-resume').click();
  await expect(page.getByTestId('exam-progress')).toContainText('第 2 個字，共 3 個');
  expect((await saved(page)).records['一'].first).toBeGreaterThanOrEqual(60);
});

test('很矮的視窗（分割畫面）寫字板不會縮到不能寫；換題後回到最上面，看得到第幾個字', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 460 });
  await openWriting(page);
  const progress = page.getByTestId('exam-progress');
  await expect(progress).toBeInViewport({ ratio: 1 });
  expect((await page.getByTestId('dictation-board').boundingBox())!.width).toBeGreaterThanOrEqual(220);
  await page.getByTestId('dictation-board').scrollIntoViewIfNeeded();
  await drawOnDictationBoard(page, charOf('一'));
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('dictation-score')).toBeVisible();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  expect(await page.evaluate(() => scrollY), '這個大小要真的會捲').toBeGreaterThan(20);
  await page.getByTestId('btn-dictation-next').click();
  await expect(progress).toContainText('第 2 個字，共 3 個');
  await expect(progress).toBeInViewport({ ratio: 1 });
});

// 12/25：空白按交卷，提醒是兩行；一下筆變回一行，整張紙往上跳約 30px，孩子正在寫的時候紙會動
for (const [width, height] of [[360, 640], [360, 740], [390, 844], [1280, 800]]) {
  for (const hint of [false, true]) {
    test(`總複習 ${width}×${height}${hint ? '（開注音提示）' : ''}：沒寫的提醒出現、下筆後消失，白紙都不動`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openWriting(page, hint);
      await expect(page.getByTestId('dictation-zhuyin-hint')).toHaveCount(hint ? 1 : 0);
      const paper = () => page.getByTestId('dictation-board').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [r.x, r.y + scrollY, r.width, r.height].map((v) => Math.round(v * 10) / 10);
      });
      await expect(page.getByTestId('btn-dictation-submit'), '一進來就看得到整顆交卷').toBeInViewport({ ratio: 1 });
      const start = await paper();
      await page.getByTestId('btn-dictation-submit').click();
      await expect(page.locator('.dictation-prompt')).toHaveText('還沒寫字喔！先寫寫看，記得多少寫多少。');
      expect(await paper(), '提醒出現').toEqual(start);
      await expect(page.getByTestId('btn-dictation-submit')).toBeInViewport({ ratio: 1 });
      await drawOnDictationBoard(page, charOf('一'));
      await expect(page.locator('.dictation-prompt')).toHaveText('聽聲音，把字寫在白紙上。');
      expect(await paper(), '下筆後').toEqual(start);
    });
  }
}

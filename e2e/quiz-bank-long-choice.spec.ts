import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

// 12/26：拼句的選項是一整句，按鈕不換行，360 寬時字跑出按鈕、右邊被畫面切掉。
// 有 16 字以上選項的題目每一題都量：字要在按鈕裡，按鈕要在畫面裡。
type Item = { id: string; stem: string; options: string[] };
type Lesson = { id: string; quizBank?: Item[] };
const lessons = readdirSync('public/content').filter((f) => /-l\d+\.json$/.test(f)).sort()
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson);
const long = lessons.flatMap((l) => (l.quizBank ?? [])
  .filter((q) => q.options.some((o) => [...o].length >= 16)).map((item) => ({ lesson: l, item })));

test('題庫的長選項：字都在按鈕裡，按鈕都在畫面裡', async ({ page }, info) => {
  test.skip(info.project.name === 'ipad', '尺寸由測試自己設，Chromium 和 WebKit 各跑一次');
  expect(long.length).toBeGreaterThanOrEqual(14);
  await unlockStoriesForTest(page, ...new Set(long.map((x) => x.lesson.id)));
  let current: Lesson = long[0].lesson;
  await page.route(/\/content\/[a-z0-9-]+-l\d+\.json/, (r) => (r.request().url().includes(`/${current.id}.json`) ? r.fulfill({ json: current }) : r.continue()));
  for (const { lesson, item } of long) {
    current = { ...lesson, quizBank: [item] };
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(`./#/lesson/${lesson.id}/quiz-bank`);
    await page.reload();
    await expect(page.getByTestId('quiz-bank-stem')).toHaveText(item.stem);
    for (const [width, height] of [[360, 640], [360, 740], [390, 844], [768, 1024]]) {
      await page.setViewportSize({ width, height });
      const boxes = await page.getByTestId('quiz-bank-choice').evaluateAll((els) => els.map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect(), box = el.getBoundingClientRect();
        // 每一段（<wbr> 隔開）裡面只能在標點後面換行，詞才不會被切成兩行
        const top = (n: Node, i: number) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return Math.round(r.getBoundingClientRect().top); };
        const torn = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE)
          .filter((n) => [...n.textContent!].some((_, i, all) => i > 0 && !/[，、；：。！？]/.test(all[i - 1]) && Math.abs(top(n, i) - top(n, i - 1)) > 4))
          .map((n) => n.textContent);
        return { said: el.textContent, torn, parts: el.querySelectorAll('wbr').length + 1, inset: Math.min(text.left - box.left, box.right - text.right), above: text.top - box.top, below: box.bottom - text.bottom, left: box.left, right: box.right };
      }));
      expect(boxes).toHaveLength(4);
      const next = (await page.getByTestId('btn-bank-next').boundingBox())!;
      expect(next.y + next.height, `${item.id} ${width}x${height} 下一題要在畫面裡`).toBeLessThanOrEqual(height);
      const over = await page.evaluate(() => { const e = document.scrollingElement!; return e.scrollHeight - e.clientHeight; });
      if (width < 768) expect(over, `${item.id} ${width}x${height} 不用捲`).toBeLessThanOrEqual(1);
      for (const b of boxes) {
        const at = `${item.id} ${width} 寬「${b.said}」`;
        expect(b.torn, `${at} 詞被切成兩行`).toEqual([]);
        if (item.stem.includes('／')) expect(b.parts, `${at} 詞段`).toBe(3);
        expect(b.inset, `${at} 字離按鈕左右`).toBeGreaterThanOrEqual(8);
        expect(Math.min(b.above, b.below), `${at} 字離按鈕上下`).toBeGreaterThanOrEqual(5);
        expect(b.left, `${at} 左邊`).toBeGreaterThanOrEqual(0);
        expect(b.right, `${at} 右邊`).toBeLessThanOrEqual(width);
      }
    }
  }
});

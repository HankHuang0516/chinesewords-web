import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';

// 12/25：手機上 19～23 字的題目排到 4～5 行，壓到木板、「下一題」掉到畫面外；
// 平板和電腦硬排一行，直的平板 10 字、橫的 15 字以上左右兩邊超出畫面，讀不到整句。
type Item = { sentence: string; ruby: unknown[] };
type Lesson = { id: string; quizzes: { items: Item[] }[] };
const lessons = readdirSync('public/content')
  .filter((f) => /^(k1b?-\d+|(hanlin|nani)-g\d-[ab]-l\d+)\.json$/.test(f)).sort()
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson);
const longest = Math.max(...lessons.flatMap((l) => l.quizzes.flatMap((q) => q.items.map((t) => t.ruby.length))));

// 標點比較窄；沒有標點的題目最占位置，有的話先挑它
function withLength(n: number, punctuation = false): { id: string; quiz: number; body: Lesson } {
  for (const l of lessons) for (const [quiz, q] of l.quizzes.entries()) {
    const at = q.items.findIndex((t) => t.ruby.length === n && (punctuation || !/[，。！？、；：「」]/.test(t.sentence)));
    if (at < 0) continue;
    // 把要看的那一題轉到第一題，其他題照舊
    const items = [...q.items.slice(at), ...q.items.slice(0, at)];
    return { id: l.id, quiz, body: { ...l, quizzes: l.quizzes.map((x, i) => (i === quiz ? { ...x, items } : x)) } };
  }
  if (!punctuation) return withLength(n, true);
  throw new Error(`沒有 ${n} 個字的題目`);
}

const SIZES: [number, number][] = [[360, 640], [390, 700], [412, 730], [360, 740], [390, 801], [390, 844], [768, 1024], [1024, 768], [1280, 800]];

for (const n of [10, 12, 19, longest]) {
  test(`${n} 個字的題目：整句在畫面裡，不用捲就按得到下一題`, async ({ page }, info) => {
    test.skip(info.project.name === 'ipad', '尺寸由測試自己設，Chromium 和 WebKit 各跑一次');
    const { id, quiz, body } = withLength(n);
    await unlockQuizzesForTest(page, id);
    await page.route(`**/content/${id}.json*`, (r) => r.fulfill({ json: body }));
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.goto(`./#/lesson/${id}/quiz/${quiz}`);
      await page.reload();
      const picture = page.locator('img.quiz-lesson-picture');
      await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      const m = await page.locator('.quiz-sentence .slots').evaluate((el) => {
        const boxes = [...el.children].filter((c) => c.tagName !== 'BR').map((c) => c.getBoundingClientRect());
        return {
          count: boxes.length,
          left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)),
          bottom: Math.max(...boxes.map((b) => b.bottom)), board: el.getBoundingClientRect().bottom,
          // 字離題板上下緣的距離；題板的金框（含陰影、亮邊）上面約 15px、下面約 21px
          top: Math.min(...[...el.querySelectorAll(':scope > .ruby .ruby-char')].map((c) => c.getBoundingClientRect().top)) - el.getBoundingClientRect().top,
          low: el.getBoundingClientRect().bottom - Math.max(...[...el.querySelectorAll(':scope > .ruby .ruby-char')].map((c) => c.getBoundingClientRect().bottom)),
          lines: Number(el.closest<HTMLElement>('.quiz-sentence')!.dataset.lines), fixedFrame: getComputedStyle(el).borderImageSource.includes('quiz-panel'),
          char: Math.min(...[...el.querySelectorAll('.ruby-char')].map((c) => c.getBoundingClientRect().height)),
        };
      });
      const at = `${n} 字 ${width}x${height}`;
      expect(m.count, at).toBe(n);
      expect(m.left, `${at} 左邊`).toBeGreaterThanOrEqual(0);
      expect(m.right, `${at} 右邊`).toBeLessThanOrEqual(width);
      expect(m.char, `${at} 字的大小`).toBeGreaterThanOrEqual(20);
      expect(m.board - m.bottom, `${at} 最後一行離木板下緣`).toBeGreaterThanOrEqual(n > 12 ? 10 : 0);
      // 12/26：兩三行時金框跟著題板變粗，最後一行壓在下框、第一行貼上框
      if (width <= 480 && m.lines > 1) {
        expect(m.fixedFrame, `${at} 金框固定粗細`).toBe(true);
        expect(m.top, `${at} 第一行離上框`).toBeGreaterThanOrEqual(18);
        expect(m.low, `${at} 最後一行離下框`).toBeGreaterThanOrEqual(25);
      }
      for (const button of ['btn-next', 'btn-say']) {
        const b = (await page.getByTestId(button).boundingBox())!;
        expect(b.y + b.height, `${at} ${button}`).toBeLessThanOrEqual(height);
      }
      const slot = (await page.getByTestId('slot').first().boundingBox())!;
      expect(slot.width, `${at} 空格不縮`).toBeGreaterThanOrEqual(64);
    }
  });
}

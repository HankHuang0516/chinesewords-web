import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { unlockQuizzesForTest, unlockStoriesForTest } from './story-progress-fixture';

// 12/25：手機小測驗選錯後浮出的注音，聲調掛到隔壁的字上、或被空格框蓋住；選項的注音只有 9px；
// 「兩個＿一起玩」的「玩」自己掉到第二行；地圖的字牌蓋住圓鈕，看不到打勾和鎖頭。
type Ruby = { c: string; z: string | null };
type Item = { sentence: string; answer: string; ruby: Ruby[] };
type Lesson = { id: string; quizzes: { items: Item[] }[] };
const lessons = readdirSync('public/content')
  .filter((f) => /^(k1b?-\d+|(hanlin|nani)-g\d-[ab]-l\d+)\.json$/.test(f)).sort()
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson);

/** 找到要看的題目，轉到那一段的第一題。 */
function pick(match: (t: Item) => boolean): { id: string; quiz: number; body: Lesson; answer: string } {
  for (const l of lessons) for (const [quiz, q] of l.quizzes.entries()) {
    const at = q.items.findIndex(match);
    if (at < 0) continue;
    const items = [...q.items.slice(at), ...q.items.slice(0, at)];
    return { id: l.id, quiz, answer: items[0].answer, body: { ...l, quizzes: l.quizzes.map((x, i) => (i === quiz ? { ...x, items } : x)) } };
  }
  throw new Error('找不到要測的題目');
}
const tones = (t: Item) => t.ruby.filter((r) => /[ˊˇˋ]/.test(r.z ?? '')).length;
const CASES: [string, (t: Item) => boolean][] = [
  ['5 個字、聲調多', (t) => t.ruby.length === 5 && tones(t) >= 4],
  ['「兩個＿一起玩」', (t) => t.sentence.startsWith('兩個') && t.sentence.includes('一起玩')],
  ['7 個字、聲調多', (t) => t.ruby.length === 7 && tones(t) >= 5],
  ['有輕聲', (t) => t.ruby.length === 6 && t.ruby.some((r) => r.z?.startsWith('˙'))],
  ['10 個字', (t) => t.ruby.length === 10 && tones(t) >= 6],
  ['12 個字、有逗號', (t) => t.ruby.length === 12 && t.sentence.includes('，')],
  ['16 個字', (t) => t.ruby.length === 16 && tones(t) >= 8],
];

/** 每個注音（含聲調）到同一行下一個字、空格、標點的距離；字卡裡的到框的距離。 */
const measure = (page: Page) => page.evaluate(() => {
  const rect = (e: Element) => e.getBoundingClientRect();
  const things = [...document.querySelectorAll('.ruby-char, .slot')].filter((e) => !e.closest('.tile-floating')).map((e) => ({ e, r: rect(e) })).filter((o) => o.r.width > 0);
  const gaps: { at: string; gap: number }[] = [];
  let small = 99;
  for (const ruby of document.querySelectorAll('.ruby')) {
    const zhuyin = ruby.querySelector('.ruby-zhuyin');
    if (!zhuyin || !rect(zhuyin).width || ruby.closest('.tile-floating')) continue; // 正在彈回去的字卡不算
    const own = ruby.querySelector('.ruby-char')!;
    const z = rect(zhuyin);
    const right = Math.max(z.right, ...[...zhuyin.children].map((c) => rect(c).right));
    let zoom = 1;
    for (let e: Element | null = zhuyin; e; e = e.parentElement) zoom *= Number(getComputedStyle(e).zoom) || 1;
    small = Math.min(small, parseFloat(getComputedStyle(zhuyin).fontSize) * zoom);
    for (const { e, r } of things) {
      if (e === own || e.contains(ruby) || r.left <= rect(own).left || r.top >= z.bottom || r.bottom <= z.top) continue;
      gaps.push({ at: `${own.textContent}→${e.textContent?.[0] ?? '空格'}`, gap: r.left - right });
    }
  }
  const slots = document.querySelector('.quiz-sentence .slots');
  const rows: number[][] = [];
  let punctuationFirst = 0;
  for (const child of slots?.children ?? []) {
    if (child.tagName === 'BR') continue;
    const r = rect(child), mid = r.top + r.height / 2;
    const row = rows.find((x) => Math.abs(x[0] - mid) < 20);
    if (row) row.push(mid); else {
      if (rows.length && /^[，。！？、；：]/.test(child.textContent ?? '')) punctuationFirst++;
      rows.push([mid]);
    }
  }
  return { count: gaps.length, bad: gaps.filter((g) => g.gap <= 0), small, rows: rows.map((r) => r.length), punctuationFirst };
});

const SIZES: [number, number][] = [[360, 740], [390, 844], [768, 1024], [1280, 800]];

for (const [name, match] of CASES) {
  test(`選錯後浮出的注音：聲調不碰隔壁的字和空格（${name}）`, async ({ page }, info) => {
    test.skip(info.project.name === 'ipad', '尺寸由測試自己設，Chromium 和 WebKit 各跑一次');
    const { id, quiz, body, answer } = pick(match);
    await unlockQuizzesForTest(page, id);
    await page.route(`**/content/${id}.json*`, (r) => r.fulfill({ json: body }));
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.goto(`./#/lesson/${id}/quiz/${quiz}`);
      await page.reload();
      await page.locator('.tile').filter({ hasNotText: answer }).first().click();
      await expect(page.locator('.quiz-sentence')).toHaveClass(/zhuyin-revealed/);
      await page.waitForTimeout(900); // 彈回去的字卡歸位
      const m = await measure(page);
      const at = `${name} ${width}x${height}`;
      expect(m.count, at).toBeGreaterThan(0);
      expect(m.bad, at).toEqual([]);
      expect(m.small, `${at} 注音的大小`).toBeGreaterThanOrEqual(11.9);
      expect(m.punctuationFirst, `${at} 標點不在行首`).toBe(0);
      if (body.quizzes[quiz].items[0].ruby.length <= 6) expect(m.rows, `${at} 排同一行`).toHaveLength(1);
      else if (m.rows.length > 1) expect(Math.min(...m.rows), `${at} 不會只剩一個字自己一行`).toBeGreaterThan(1);
    }
  });
}

test('故事、拼詞的注音聲調不碰隔壁的字和標點', async ({ page }, info) => {
  test.skip(info.project.name === 'ipad', '尺寸由測試自己設，Chromium 和 WebKit 各跑一次');
  await unlockStoriesForTest(page, 'k1-04');
  await unlockQuizzesForTest(page, 'k1-04');
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const route of ['story', `char/${encodeURIComponent('課')}/word`]) {
      await page.goto(`./#/lesson/k1-04/${route}`);
      await expect(page.locator('.ruby-zhuyin').first()).toBeAttached();
      const m = await measure(page);
      expect(m.bad, `${route} ${width}`).toEqual([]);
      expect(m.small, `${route} ${width}`).toBeGreaterThanOrEqual(11.9);
    }
  }
});

test('課程地圖：字牌在圓鈕下緣，打勾、鎖頭、播放看得到，牌子不碰別的站', async ({ page }, info) => {
  test.skip(info.project.name === 'ipad', '尺寸由測試自己設，Chromium 和 WebKit 各跑一次');
  await unlockQuizzesForTest(page, 'k1-04');
  for (const [width, height] of [[360, 640], [390, 700], ...SIZES]) {
    await page.setViewportSize({ width, height });
    for (const id of ['k1-01', 'k1-04']) {
      await page.goto(`./#/lesson/${id}`);
      await page.reload(); // 手機排法在進頁面時決定
      await expect(page.locator('.station').first()).toBeVisible();
      const bad = await page.locator('.clay-lesson-map').evaluate((main) => {
        const stations = [...main.querySelectorAll('.station')].map((s) => ({
          name: s.textContent, circle: s.querySelector('.clay-station-art, .station-icon')!.getBoundingClientRect(),
          label: s.querySelector('.station-char, .station-label')!.getBoundingClientRect(),
        }));
        const hit = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        // 圓鈕是圓的：牌子到圓心的最近距離要大於半徑
        const near = (c: DOMRect, l: DOMRect) => {
          const x = c.left + c.width / 2, y = c.top + c.height / 2;
          return Math.hypot(Math.max(l.left - x, 0, x - l.right), Math.max(l.top - y, 0, y - l.bottom)) - c.width / 2;
        };
        return stations.flatMap((s, i) => [
          ...((s.circle.bottom - s.label.top) / s.circle.height > .3 ? [`${s.name}：牌子蓋住圓鈕`] : []),
          ...stations.flatMap((t, j) => (i === j ? [] : [
            ...(near(t.circle, s.label) < 0 ? [`${s.name} 的牌子碰到 ${t.name} 的圓鈕`] : []),
            ...(i < j && hit(s.label, t.label) ? [`${s.name}、${t.name} 的牌子相碰`] : []),
          ])),
        ]);
      });
      expect(bad, `${id} ${width}x${height}`).toEqual([]);
    }
  }
});

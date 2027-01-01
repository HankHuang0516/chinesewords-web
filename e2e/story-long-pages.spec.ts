import { expect, test } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { turnToStoryPage, unlockStoriesForTest } from './story-progress-fixture';

// 12/25：三年級起的故事一頁最多 173 字，1024、1280 寬的字超出書、蓋到下面的按鈕。
// 每種寬度都看：全部課裡最長的幾頁，加上每一冊最長的那一頁（課文改了會自動換）。
type Row = { id: string; index: number; length: number; text: string };
const readyIds = new Set((JSON.parse(readFileSync('public/content/index.json', 'utf8')).grades as any[]).flatMap((g) => g.terms.flatMap((t: any) => t.lessons)).filter((l: any) => l.ready).map((l: any) => l.id)); // ready:false 未開放課不進故事頁
const rows: Row[] = readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f)).flatMap((f) => {
  const lesson = JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson;
  if (!readyIds.has(lesson.id)) return [];
  return lesson.story.pages.map((p, index) => ({ id: lesson.id, index, length: [...p.text].length, text: p.ruby.map((r) => r.c).join('') }));
}).sort((a, b) => b.length - a.length);
const bookOf = (id: string) => id.replace(/-l?\d\d$/, '');
const hanzi = (text: string) => (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
// 10～12 個字的短頁也看：手機上曾經整本書超出畫面、最後一列看不到
const short = rows.filter((r) => hanzi(r.text) >= 9 && hanzi(r.text) <= 12).slice(0, 8);
const picked = [...rows.slice(0, 3), ...short, ...[...new Set(rows.map((r) => bookOf(r.id)))].map((book) => rows.find((r) => bookOf(r.id) === book)!)]
  .filter((r, i, all) => all.findIndex((x) => x.id === r.id && x.index === r.index) === i);

for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1024, 768], [1280, 800]]) {
  test(`故事最長和 10 字上下的 ${picked.length} 頁 ${width}×${height}：字都在書裡、不壓按鈕和頁碼、一個字都不少`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      localStorage.setItem('chinesewords-voice-note-seen', '1');
      localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
    });
    await unlockStoriesForTest(page, ...new Set(picked.map((r) => r.id)));
    const problems: unknown[] = [];
    for (const row of picked) {
      await page.goto('about:blank');
      await page.goto(`./#/lesson/${row.id}/story`);
      await turnToStoryPage(page, row.index);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const story = page.getByTestId('story-page');
      const parts = Number(await story.getAttribute('data-parts'));
      let read = '';
      for (let part = 0; part < parts; part++) {
        if (part) await page.getByTestId('btn-next-page').click();
        await expect(story).toHaveAttribute('data-part', String(part));
        const seen = await page.evaluate(() => {
          const box = (el: Element) => el.getBoundingClientRect();
          const hits = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
          const view = box(document.querySelector('.story-window')!);
          const book = box(document.querySelector('.story-body')!);
          const shown = [...document.querySelectorAll('.story-words .ruby')].filter((el) => box(el).bottom > view.top + 1 && box(el).top < view.bottom - 1);
          const controls = [...document.querySelectorAll('.r3-story-turn, .r3-story-finish button, .story-done, .story-page-no, .topbar .round-btn, .story-pic img')];
          return {
            text: shown.map((el) => el.querySelector('.ruby-char')!.textContent).join(''),
            cut: shown.filter((el) => box(el).top < view.top - 1 || box(el).bottom > view.bottom + 1).length,
            outside: shown.filter((el) => box(el).top < book.top - 1 || box(el).bottom > book.bottom + 1 || box(el).left < book.left - 1 || box(el).right > book.right + 1).length,
            covered: controls.filter((c) => shown.some((el) => hits(box(el), box(c)))).map((c) => String(c.className)),
            below: Math.max(0, Math.round(book.bottom - innerHeight)),
            small: shown.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 28).length,
          };
        });
        read += seen.text;
        if (seen.cut || seen.outside || seen.below || seen.covered.length || seen.small) problems.push({ page: `${row.id} 第${row.index + 1}頁 第${part + 1}段`, ...seen });
      }
      if (read !== row.text) problems.push({ page: `${row.id} 第${row.index + 1}頁`, 少了字: read.length, 應該有: row.text.length });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), row.id).toBeLessThanOrEqual(1);
    }
    expect(problems).toEqual([]);
  });
}

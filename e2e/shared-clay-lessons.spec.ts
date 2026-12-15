import { unlockStoriesForTest } from './story-progress-fixture';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { LessonIndex, Lesson } from '../src/data/types';

const index = JSON.parse(readFileSync('public/content/index.json', 'utf8')) as LessonIndex;
const lessons: string[] = [];
JSON.stringify(index, (key, obj) => { if(key === 'id' && typeof obj === 'string' && /^k1b?-\d+$/.test(obj)) lessons.push(obj); return obj; });

test('每一課使用同一套黏土地圖，缺專屬背景不請求 404，路線不蓋住操作', async ({page}, info) => {
  test.setTimeout(150_000);
  const viewports = info.project.name === 'mobile' ? [[360,640],[360,740],[390,700],[390,844],[412,730],[412,915]] : [[1024,768]];
  const missing: string[] = [];
  page.on('response', r => { if (r.status() === 404 && r.url().includes('/art/bg/map-')) missing.push(r.url()); });
  const blocked: unknown[] = [];
  for (const [width,height] of viewports) for (const id of [...new Set(lessons)]) {
    await page.setViewportSize({width,height});
    await page.goto(`./#/lesson/${id}`);
    const map = page.locator('.clay-lesson-map');
    await expect(map).toBeVisible();
    const bg = page.getByTestId('screen-bg');
    const variant = info.project.name === 'mobile' ? 'phone' : 'tablet';
    await expect(bg).toHaveAttribute('data-requested-bg-id', `bg/map-${id}-${variant}`);
    await expect(bg).toHaveAttribute('data-bg-id', `bg/map-${id}-${variant}`);
    await expect.poll(() => bg.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const issues = await map.evaluate(root => {
      const boxes = Array.from(root.querySelectorAll('.station-wrap, .clay-map-next'), el => ({rect: el.getBoundingClientRect(), label: el.textContent}));
      const area = (a: DOMRect,b: DOMRect) => Math.max(0, Math.min(a.right,b.right)-Math.max(a.left,b.left))
        * Math.max(0, Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
      return boxes.flatMap((x, i) => boxes.slice(i+1).filter(y => area(x.rect,y.rect) > 1).map(y => [x.label,y.label,area(x.rect,y.rect)]));
    });
    blocked.push(...issues.map(issue => [width,height,id,issue]));
  }
  expect(missing).toEqual([]);
  expect(blocked).toEqual([]);
});

test('首課及下學期的筆順、拼詞、拼句、測驗與故事都有黏土樣式', async ({page}) => {
  await unlockStoriesForTest(page, 'k1-00', 'k1b-12');
  for (const id of ['k1-00','k1b-12']) {
    const lesson = JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8')) as Lesson;
    const char = encodeURIComponent(lesson.chars[0].char);
    for (const step of ['stroke','word','sentence']){
      await page.goto(`./#/lesson/${id}/char/${char}/${step}`);
      await expect(page.locator(`.clay-${step}`)).toBeVisible();
    }
    await page.goto(`./#/lesson/${id}/quiz/0`);
    await expect(page.locator('.clay-quiz')).toBeVisible();
    await page.goto(`./#/lesson/${id}/story`);
    await expect(page.locator('.clay-story')).toBeVisible();
  }
});

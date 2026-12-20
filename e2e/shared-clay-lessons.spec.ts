import { unlockStoriesForTest } from './story-progress-fixture';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { LessonIndex, Lesson } from '../src/data/types';

const index = JSON.parse(readFileSync('public/content/index.json', 'utf8')) as LessonIndex;
const lessons: string[] = [];
JSON.stringify(index, (key, obj) => { if(key === 'id' && typeof obj === 'string' && /^k1b?-\d+$/.test(obj)) lessons.push(obj); return obj; });

test('每一課使用同一套黏土地圖，缺專屬背景不請求 404，路線不蓋住操作', async ({page}, info) => {
  test.setTimeout(150_000);
  const viewports = info.project.name === 'mobile' ? [[360,640],[360,740],[390,700],[390,844],[412,730],[412,915]] : [[768,1024],[1024,768]];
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
    await expect(bg).toHaveAttribute('data-bg-id', `bg/home-${variant}`); // Hank #120: map 用無路 home 場景，路線只畫一條
    await expect.poll(() => bg.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const issues = await map.evaluate(root => {
      // Include the protruding caption and earned stars, not just the 56px hit area.
      const bounds = Array.from(root.querySelectorAll('.station-wrap'), wrap => {
        const parts = [wrap, ...wrap.querySelectorAll('.station-label,.station-char,.station-quiz-stars')].map(node => node.getBoundingClientRect());
        return {left: Math.min(...parts.map(r => r.left)), right: Math.max(...parts.map(r => r.right)),
          top: Math.min(...parts.map(r => r.top)), bottom: Math.max(...parts.map(r => r.bottom)), label: wrap.textContent};
      });
      const reserved = Array.from(root.querySelectorAll('.clay-map-next,.clay-map-mascot'), node => {
        const r = node.getBoundingClientRect();
        return {left:r.left, right:r.right, top:r.top, bottom:r.bottom, label:node.className};
      }).filter(r => r.right > r.left && r.bottom > r.top);
      const intersects = (a: typeof bounds[number], b: typeof bounds[number]) =>
        Math.min(a.right,b.right)-Math.max(a.left,b.left) > .05 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) > .05;
      return bounds.flatMap((station, i) => [
        ...(station.left < 6 || station.right > innerWidth - 6 ? [[i+1, '頁緣', station]] : []),
        ...bounds.slice(i+1).flatMap((other, j) => intersects(station, other) ? [[i+1, i+j+2, station.label, other.label]] : []),
        ...reserved.filter(other => intersects(station, other)).map(other => [i+1, other.label]),
      ]);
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

test('站數較多的首課沿黏土小路排列，沒有蓋住背景的白板', async ({page}, info) => {
  const [width,height] = info.project.name === 'mobile' ? [412,915] : [1024,768];
  await page.setViewportSize({width,height});
  await page.goto('./#/lesson/k1-00');
  const map = page.locator('.clay-lesson-map-dense');
  const path = map.locator('.map-path');
  await expect(path).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(path.locator('.station-wrap')).toHaveCount(13);
  await expect(path.locator(`.dense-map-trail-${width < 640 ? 'phone' : 'tablet'} .dense-map-trail-clay`)).toBeVisible();
  const alignment = await path.evaluate(el => {
    const route = el.querySelector<SVGPathElement>(innerWidth <= 640 ? '#long-trail-phone' : '#long-trail-tablet')!;
    const points = Array.from({length: 1001}, (_, i) => route.getPointAtLength(route.getTotalLength() * i / 1000));
    const r = el.getBoundingClientRect();
    return Array.from(el.querySelectorAll('.station-wrap'), node => {
      const rect = node.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      return Math.min(...points.map(p => Math.hypot(x - r.left - p.x * r.width / 100, y - r.top - p.y * r.height / 100)));
    });
  });
  expect(Math.max(...alignment)).toBeLessThan(3);
  const story = page.getByTestId('story-station');
  await story.scrollIntoViewIfNeeded();
  await expect(story).toBeInViewport();
  await expect(page.getByRole('button', {name:'繼續這一課'})).toBeEnabled();
});

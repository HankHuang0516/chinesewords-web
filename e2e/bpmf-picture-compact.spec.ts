import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { pictureTarget } from './bpmf-picture-target';

const lesson = JSON.parse(readFileSync('public/content/bpmf-07.json', 'utf8')) as Lesson;
const sizes = [[360, 640], [392, 680], [412, 730], [1024, 768]] as const;

async function expectControlsInViewport(page: Page, label: string) {
  const options = page.getByTestId('picquiz-option');
  const next = page.getByTestId('btn-picquiz-next');
  await expect(options).toHaveCount(3);
  await expect(next).toBeVisible();
  const result = await page.evaluate(() => {
    const viewport = window.visualViewport;
    const width = viewport?.width ?? innerWidth;
    const height = viewport?.height ?? innerHeight;
    const root = document.scrollingElement;
    const nodes = [...document.querySelectorAll<HTMLElement>('[data-testid=picquiz-option], [data-testid=btn-picquiz-next]')];
    return {
      width, height, top: window.scrollY, horizontal: (root?.scrollWidth ?? 0) - width,
      vertical: (root?.scrollHeight ?? 0) - height,
      controls: nodes.map(el => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const parent = el.closest('.picture-quiz');
        const minimum = el.dataset.testid === 'picquiz-option' ? 72 : 56;
        return { name: el.dataset.testid, bottom: r.bottom, min: Math.min(r.width, r.height),
          minimum, visible: r.top >= -1 && r.left >= -1 && r.right <= width + 1 && r.bottom <= height + 1 &&
            hit !== null && el.contains(hit) && parent !== null };
      }),
    };
  });
  console.log(label, JSON.stringify(result));
  expect(result.top, label).toBe(0);
  expect(result.horizontal, label).toBeLessThanOrEqual(1);
  expect(result.vertical, label).toBeLessThanOrEqual(1);
  for (const item of result.controls) {
    expect(item.visible, `${label} ${item.name}, bottom=${item.bottom} / ${result.height}`).toBe(true);
    expect(item.min, item.name).toBeGreaterThanOrEqual(item.minimum);
  }
}

for (const [width, height] of sizes) {
  test(`圖卡複習兩種題型的選項與下一步完整顯示 ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const sample = { learnedAt: '2026-12-18T00:00:00Z', writeCount: 1, mistakes: 0, lastPracticedAt: '2026-12-18T00:00:00Z' };
    await page.addInitScript(({ id, group, sample }) => {
      localStorage.setItem('bpmf-progress', JSON.stringify({ version: 1,
        chars: { [id]: Object.fromEntries(group.map(c => [c, sample])) }, quizStars: {} }));
    }, { id: lesson.id, group: lesson.groups[0], sample });
    await page.goto('./#/lesson/bpmf-07');
    await page.getByTestId('picquiz-station').first().click();
    // Stable at the time of measuring, even with an illustration loaded from disk.
    const art = page.getByTestId('picquiz-target').locator('img');
    await expect.poll(() => art.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const next = page.getByTestId('btn-picquiz-next');
    const seen = new Set<string>();
    for (let n=0; n<lesson.groups[0].length*2; n++) {
      const target = await pictureTarget(page, lesson);
      expect(seen.has(target.key)).toBe(false); seen.add(target.key);
      const question = target.kind + ' ' + target.char;
      await expect(next).toBeDisabled();
      await expectControlsInViewport(page, `${question}未作答`);
      await page.locator(`[data-testid=picquiz-option][data-char="${target.char}"]`).click();
      await expect(next).toBeEnabled();
      await expectControlsInViewport(page, `${question}答對`);
      await next.click();
    }
    expect(seen.size).toBe(lesson.groups[0].length*2);
    await expect(page.getByTestId('picquiz-finished')).toBeVisible();
    await expect(page.getByTestId('picquiz-stars')).toHaveAttribute('aria-label','得到 3 顆星');
  });
}

// A pending answer illustration must never show the previous question's
// decoded image. The loading text must also fit the smallest supported screen.
for (const [width,height] of [[320,568],[390,844]] as const) {
  test(`圖卡當題圖延遲時占位完整且不顯示舊圖 ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({width,height});
    await page.addInitScript(() => {
      const sample = { learnedAt:'2026-01-01T00:00:00Z', writeCount:1, mistakes:0, lastPracticedAt:'2026-01-01T00:00:00Z' };
      localStorage.setItem('bpmf-progress', JSON.stringify({version:1,chars:{'bpmf-01':Object.fromEntries(['ㄅ','ㄆ','ㄇ'].map(c=>[c,sample]))},quizStars:{},quizMistakes:[],storyRead:{},totalSeconds:0}));
      localStorage.setItem('bpmf-voice-note-seen','1');
      localStorage.setItem('bpmf-settings',JSON.stringify({version:1,voice:false,zhuyin:true,speed:'mid',hand:'right',strokeSpeed:'mid'}));
    });
    let release!:()=>void, delayed=0;
    const gate = new Promise<void>(resolve => { release=resolve; });
    await page.route('**/art/bpmf-01/1d5rtgi.webp', async route => {
      delayed++;
      await gate;
      await route.continue();
    });
    try {
      await page.goto('./#/lesson/bpmf-01/picquiz/0');
      const target=page.getByTestId('picquiz-target');
      await expect(target.locator('img')).toHaveAttribute('data-art-id','bpmf-01/0s1wxkd');
      await expect.poll(()=>target.locator('img').evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await page.locator('[data-testid=picquiz-option][data-char="ㄅ"]').click();
      await page.getByTestId('btn-picquiz-next').click();
      const placeholder = target.locator('.art-placeholder');
      await expect(placeholder).toHaveAttribute('data-art-id','bpmf-01/1d5rtgi');
      await expect(placeholder).toContainText('插圖準備中');
      await expect(target.locator('img')).toHaveCount(0);
      await expect.poll(()=>delayed).toBeGreaterThan(0);
      const fits=await placeholder.locator('.art-placeholder-id').evaluate(el=>{
        const a=el.getBoundingClientRect(),b=el.parentElement!.getBoundingClientRect();
        return a.left>=b.left-1 && a.right<=b.right+1 && a.top>=b.top-1 && a.bottom<=b.bottom+1
          && document.documentElement.scrollWidth<=innerWidth;
      });
      expect(fits).toBe(true);
    } finally { release(); }
    await expect(page.getByTestId('picquiz-target').locator('img')).toHaveAttribute('data-art-id','bpmf-01/1d5rtgi');
    await expect.poll(()=>page.getByTestId('picquiz-target').locator('img').evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  });
}

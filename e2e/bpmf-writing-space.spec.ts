import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { writeCharacter } from './write-character';

const sizes = [
  { width: 1024, height: 768 }, { width: 390, height: 844 },
  { width: 412, height: 730 }, { width: 360, height: 640 },
];
const mode = ['trace', 'clay'] as const;
const lesson = JSON.parse(readFileSync(new URL('../public/content/bpmf-01.json', import.meta.url), 'utf8'));
const start = lesson.chars[0].hanziWriter.medians[0][0] as [number, number];

async function openWriting(page: Page, useClay: boolean) {
  await page.goto(`./${useClay ? '?mode=clay' : '?mode=trace'}#/lesson/bpmf-01/char/${encodeURIComponent('ㄅ')}/stroke`);
  await page.getByTestId('btn-rewrite').click();
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase', 'quiz');
}
async function makeMistake(page: Page, useClay: boolean) {
  if (useClay) {
    const b = (await page.locator('.clay-svg').boundingBox())!;
    await page.mouse.move(b.x + start[0] / 1024 * b.width, b.y + (900 - start[1]) / 1024 * b.height);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.94, b.y + b.height * 0.06);
    await page.mouse.up();
  } else {
    const b = (await page.locator('.writer-host svg').boundingBox())!;
    await page.mouse.move(b.x + b.width * 0.82, b.y + b.height * 0.8);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.97, b.y + b.height * 0.8, { steps: 8 });
    await page.mouse.up();
  }
}
for (const viewport of sizes) {
  for (const variant of mode) {
    test(`ㄅㄆㄇ ${variant} writing layout ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openWriting(page, variant === 'clay');
      await expect(page.locator('.stroke-example')).toHaveCount(0);
      await expect(page.getByTestId('stroke-meta')).toHaveText(/1 畫/);
      const geo = await page.getByTestId('writer-box').evaluate((board) => {
        const boardBox = board.getBoundingClientRect();
        const surfaces = [board, ...Array.from(document.querySelectorAll('.flow-stroke button'))].map((el) => el.getBoundingClientRect());
        const inside = surfaces.every(({ left, top, right, bottom }) => left >= -1 && top >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1);
        const overlap = surfaces.slice(1).some((r, i) => surfaces.slice(0, i + 1).some(s => r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top));
        const surface = board.querySelector<SVGSVGElement>('.writer-host svg')!;
        return { edge: boardBox.width, height: boardBox.height, actual: surface.getBoundingClientRect().width, inside, overlap, smallest: Math.min(...surfaces.slice(1).flatMap(r=>[r.width,r.height])) };
      });
      expect(geo.height).toBeCloseTo(geo.edge);
      const writingEdges: Record<number, number> = { 1024: 448, 390: 362, 412: 370, 360: 332 };
      expect(geo.edge).toBeCloseTo(writingEdges[viewport.width], 0);
      expect(geo.edge - geo.actual).toBeLessThanOrEqual(10);
      expect(geo.inside).toBe(true);
      expect(geo.overlap).toBe(false);
      expect(geo.smallest).toBeGreaterThanOrEqual(56);
      for (const id of ['btn-replay', 'btn-rewrite', 'btn-say', 'btn-next']) {
        const button = page.getByTestId(id);
        const pill = await button.locator(':scope > span:not(.art-slot)').boundingBox();
        expect(pill?.height, `${id} visible label height`).toBeGreaterThanOrEqual(48);
        const art = button.locator('img.art-slot');
        await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
        const visibleArt = await art.evaluate((img: HTMLImageElement) => {
          const canvas = document.createElement('canvas');
          const { naturalWidth: width, naturalHeight: height } = img;
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          const { data } = ctx.getImageData(0, 0, width, height);
          let l = width, t = height, r = -1, b = -1;
          for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] < 128) continue;
            l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x); b = Math.max(b, y);
          }
          const box = img.getBoundingClientRect();
          const scaleX = box.width / width;
          const scaleY = box.height / height;
          const scale = getComputedStyle(img).objectFit === 'contain' ? Math.min(scaleX, scaleY) : null;
          return Math.min((r - l + 1) * (scale ?? scaleX), (b - t + 1) * (scale ?? scaleY));
        });
        expect(visibleArt, `${id} visible artwork short dimension`).toBeGreaterThanOrEqual(44);
      }
    });
  }
}
for (const useClay of [false, true]) {
  test(`ㄅㄆㄇ ${useClay ? 'clay' : 'trace'} first mistake pulses three times and restarts without capturing the pointer`, async ({ page }) => {
    await page.setViewportSize(sizes[1]);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openWriting(page, useClay);
    await makeMistake(page, useClay);
    const hint = page.getByTestId('stroke-mistake-hint');
    await expect(hint).toBeVisible();
    await expect(hint.locator(useClay ? '.stroke-hint-groove' : '.stroke-hint-trace')).toBeAttached();
    await expect(hint).toHaveCSS('pointer-events', 'none');
    await expect(hint.locator('.stroke-hint-frame')).toHaveCSS('border-top-color', 'rgb(184, 41, 53)');
    const state = await hint.evaluate((el) => {
      const animation = el.getAnimations()[0];
      const steps = [400, 800, 1400, 1800, 2400, 2800];
      animation.pause();
      return {
        duration: animation.effect!.getTiming().duration,
        pulses: steps.map(t => {
          animation.currentTime = t;
          return Number(getComputedStyle(el).opacity);
        }),
      };
    });
    expect(state.duration).toBe(3000);
    expect(state.pulses).toEqual([1, 0, 1, 0, 1, 0]);
    await makeMistake(page, useClay);
    await expect(hint).toHaveAttribute('data-revision', '2');
    await expect(hint).toHaveCount(0, { timeout: 3800 });
  });
  test(`ㄅㄆㄇ ${useClay ? 'clay' : 'trace'} can finish writing while the hint is lit`, async ({ page }) => {
    await page.setViewportSize(sizes[1]);
    await openWriting(page, useClay);
    await makeMistake(page, useClay);
    await expect(page.getByTestId('stroke-mistake-hint')).toBeVisible();
    if (useClay) {
      const b=(await page.locator('.clay-svg').boundingBox())!;
      const pts=lesson.chars[0].hanziWriter.medians[0].map(([x,y]:[number,number])=>[b.x+x/1024*b.width,b.y+(900-y)/1024*b.height]);
      await page.mouse.move(pts[0][0], pts[0][1]);
      await page.mouse.down();
      for (const [x,y] of pts.slice(1)) await page.mouse.move(x,y,{steps:2});
      await page.mouse.up();
    } else await writeCharacter(page,lesson.chars[0]);
    await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','done');
    await expect(page.getByTestId('btn-next')).toBeEnabled();
    await expect(page.getByTestId('stroke-mistake-hint')).toHaveCount(0);
  });
  test(`ㄅㄆㄇ ${useClay ? 'clay' : 'trace'} reduced motion keeps yellow steady without flashing the red frame`, async ({ page }) => {
    await page.setViewportSize(sizes[1]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openWriting(page, useClay);
    await makeMistake(page, useClay);
    const hint = page.getByTestId('stroke-mistake-hint');
    await expect(hint.locator('.stroke-hint-frame')).toBeHidden();
    const state = await hint.evaluate((el) => {
      const animation = el.getAnimations()[0];
      animation.pause();
      const opacity = [800, 1600, 2000, 2100].map(t => {
        animation.currentTime = t;
        return Number(getComputedStyle(el).opacity);
      });
      return { duration: animation.effect!.getTiming().duration, opacity };
    });
    expect(state.duration).toBe(2200);
    for (const opacity of state.opacity.slice(0, 3)) expect(opacity).toBeCloseTo(1);
    expect(state.opacity[3]).toBeCloseTo(0.5);
  });
}


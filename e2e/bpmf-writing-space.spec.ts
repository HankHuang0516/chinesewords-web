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
  test(`ㄅㄆㄇ ${useClay ? 'clay' : 'trace'} draws the wrong stroke in red, restarts and clears`, async ({ page }) => {
    await page.setViewportSize(sizes[1]);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openWriting(page, useClay);
    await makeMistake(page, useClay);
    const hint = page.getByTestId('stroke-mistake-hint');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveAttribute('data-stroke', '0');
    await expect(hint).toHaveAttribute('data-revision', '1');
    await expect(hint).toHaveCSS('pointer-events', 'none');
    const line = hint.locator('.stroke-guide-path');
    await expect(line).toHaveCSS('stroke', 'rgb(214, 40, 40)');
    const median = lesson.chars[0].hanziWriter.medians[0] as number[][];
    const expectedPath = median.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
    await expect(line).toHaveAttribute('d', expectedPath);
    const draw = await line.evaluate(el => {
      const animation = el.getAnimations().find(a => (a as CSSAnimation).animationName === 'stroke-guide-draw')!;
      animation.pause();
      const duration = Number(animation.effect!.getTiming().duration);
      return { duration, offsets: [0.1, 0.5, 0.9].map(fraction => {
        animation.currentTime = duration * fraction;
        return parseFloat(getComputedStyle(el).strokeDashoffset);
      }) };
    });
    expect(draw.duration).toBe(1800); // This long ㄅ stroke hits the duration cap.
    expect(draw.offsets.every(Number.isFinite)).toBe(true);
    expect(draw.offsets[0]).toBeGreaterThan(draw.offsets[1]);
    expect(draw.offsets[1]).toBeGreaterThan(draw.offsets[2]);
    await makeMistake(page, useClay);
    await expect(hint).toHaveAttribute('data-revision', '2');
    await expect(hint).toHaveCount(0, { timeout: 3800 });
    await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase', 'quiz');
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
  test(`ㄅㄆㄇ ${useClay ? 'clay' : 'trace'} reduced motion holds the red guide before fading once`, async ({ page }) => {
    await page.setViewportSize(sizes[1]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openWriting(page, useClay);
    await makeMistake(page, useClay);
    const hint = page.getByTestId('stroke-mistake-hint');
    await expect(hint.locator('.stroke-guide-path')).toBeAttached();
    const state = await hint.evaluate(el => {
      const hold = el.getAnimations().find(a => (a as CSSAnimation).animationName === 'stroke-guide-hold')!;
      hold.pause();
      const duration = Number(hold.effect!.getTiming().duration);
      const opacity = [0.2, 0.4, 0.6, 0.8, 0.91, 0.98].map(fraction => {
        hold.currentTime = duration * fraction;
        return Number(getComputedStyle(el).opacity);
      });
      return { duration, opacity };
    });
    expect(state.duration).toBe(2500); // 1800ms draw + 700ms hold for ㄅ.
    for (const opacity of state.opacity.slice(0, 4)) expect(opacity).toBeCloseTo(1);
    expect(state.opacity[4]).toBeCloseTo(0.5);
    expect(state.opacity[5]).toBeLessThan(state.opacity[4]);
  });
}

// #910：圖片旁的說明字不能被右邊「N 畫」標籤蓋住，也不能直接壓在木頭背景上。
// ㄆ「蘋果 ㄆㄧㄥˊ ㄍㄨㄛˇ，ㄆ在裡面」是全部符號裡最長的說明字，一起驗。
for (const width of [360, 390, 405, 430]) {
  for (const symbol of ['ㄅ', 'ㄆ']) {
    test(`ㄅㄆㄇ ${symbol} 說明字不被筆畫標籤蓋住 ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`./#/lesson/bpmf-01/char/${encodeURIComponent(symbol)}/stroke`);
      await expect(page.getByTestId('bpmf-rep')).toBeVisible();
      const geo = await page.evaluate(() => {
        const span = document.querySelector('[data-testid="bpmf-rep"] span')!;
        const meta = document.querySelector('[data-testid="stroke-meta"]')!;
        const s = span.getBoundingClientRect();
        const m = meta.getBoundingClientRect();
        return {
          overlapX: Math.max(0, Math.min(s.right, m.right) - Math.max(s.left, m.left)),
          overlapY: Math.max(0, Math.min(s.bottom, m.bottom) - Math.max(s.top, m.top)),
          left: s.left, right: s.right, metaRight: m.right,
          bg: getComputedStyle(span).backgroundColor,
          scrollW: document.documentElement.scrollWidth,
        };
      });
      expect(geo.overlapX * geo.overlapY, '說明字與「N 畫」重疊面積').toBe(0);
      expect(geo.left).toBeGreaterThanOrEqual(0);
      expect(geo.right).toBeLessThanOrEqual(width);
      expect(geo.metaRight).toBeLessThanOrEqual(width);
      expect(geo.scrollW).toBeLessThanOrEqual(width);
      expect(geo.bg).not.toBe('rgba(0, 0, 0, 0)');
    });
  }
}

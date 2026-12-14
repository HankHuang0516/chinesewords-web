import { chromium, webkit } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [url, scenario, outputDir = 'docs/pr-assets/art/01'] = process.argv.slice(2);
if (!url || !['before', 'after'].includes(scenario)) throw new Error('用法：node scripts/capture-xiaoya.mjs <本機網址> before|after [輸出資料夾]');
if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('只在本機截圖');
const output = resolve(outputDir);
mkdirSync(output, { recursive: true });
const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8'));
const first = lesson.quizzes[0].items[0];
const start = '2026-12-14T00:00:00Z';
const progress = { version: 1, chars: { 'k1-01': Object.fromEntries(lesson.groups[0].map(c => [
  c, { learnedAt: start, lastPracticedAt: start, writeCount: 0, mistakes: 0 },
])) }, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0 };
const engine = process.env.SCREENSHOT_ENGINE === 'webkit' ? webkit : chromium;
const browser = await engine.launch(engine === chromium && process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {});
try {
  for (const [label, width, height] of [['ipad', 1024, 768], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: label === 'mobile' });
    const external = [];
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    await page.addInitScript(p => localStorage.setItem('chinesewords-progress', JSON.stringify(p)), progress);
    await page.goto(new URL('#/lesson/k1-01', url).href);
    await page.locator('[data-testid=quiz-station][data-quiz-index="0"]').click();
    const check = async (name) => {
      const pic = page.locator(`img[data-xiaoya="${name}"]`);
      if (scenario === 'after') {
        await pic.waitFor({ state: 'visible' });
        await pic.evaluate(img => img.decode());
        const geometry = await pic.evaluate(img => {
          const bounds = img.getBoundingClientRect();
          const cue = img.parentElement.getBoundingClientRect();
          const text = img.nextElementSibling.getBoundingClientRect();
          const gap = Math.max(text.left - bounds.right, text.top - bounds.bottom);
          const inset = Math.min(text.left - cue.left, cue.right - text.right,
            text.top - cue.top, cue.bottom - text.bottom);
          const tiles = [...document.querySelectorAll('[data-testid="tile"]')].map(el => el.getBoundingClientRect());
          const overlaps = tiles.some(r => r.left < cue.right && r.right > cue.left && r.top < cue.bottom && r.bottom > cue.top);
          return {
            width: bounds.width, height: bounds.height, gap, inset, overlaps,
            overflow: document.documentElement.scrollWidth > window.innerWidth ||
              cue.left < 0 || cue.right > window.innerWidth || cue.top < 0 || cue.bottom > window.innerHeight,
          };
        });
        const expected = label === 'ipad' ? 96 : 72;
        if (geometry.width !== expected || geometry.height !== expected || geometry.gap < 5.99 ||
            geometry.inset < 5.99 || geometry.overlaps || geometry.overflow) {
          throw new Error(`小芽版面不符：${label}/${name} ${JSON.stringify(geometry)}`);
        }
        console.log(`${engine.name()} ${label}/${name} ${JSON.stringify(geometry)}`);
        if (process.env.XIAOYA_ALL_STATES === '1') {
          await page.screenshot({ path: resolve(output, `${label}-${name}.jpg`), type: 'jpeg', quality: 92, animations: 'disabled' });
        }
      } else if (await pic.count()) throw new Error('修改前畫面不該有小芽');
    };
    if (process.env.XIAOYA_ALL_STATES === '1') {
      const demo = page.getByTestId('quiz-demo');
      await demo.waitFor({ state: 'attached' });
      await demo.waitFor({ state: 'detached' });
    }
    await check('encourage');
    const drag = async (char) => {
      const tile = page.locator(`[data-testid=tile][data-char="${char}"]`).first();
      const slot = page.locator('[data-testid=slot][data-index="0"]');
      await tile.scrollIntoViewIfNeeded();
      const t = await tile.boundingBox();
      const s = await slot.boundingBox();
      await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
      await page.mouse.down();
      await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2, { steps: 12 });
      await page.mouse.up();
    };
    await drag(first.options.find(x => x !== first.answer));
    await check('comfort');
    if (await page.locator('[data-testid=hearts]').getAttribute('data-hearts') !== '4') throw new Error('錯題未掉一顆心');
    await drag(first.answer);
    await page.getByText('答對了！', { exact: false }).waitFor();
    await check('correct');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: resolve(output, `${label}-${scenario}.jpg`), type: 'jpeg', quality: 90, animations: 'disabled' });
    await page.locator('[data-testid=btn-next]').click();
    for (const item of lesson.quizzes[0].items.slice(1)) {
      await drag(item.answer);
      await page.locator('[data-testid=btn-next]').click();
    }
    await check('happy');
    if (await page.locator('[data-testid=quiz-stars]').getAttribute('data-stars') !== '2') throw new Error('星星計分不符');
    if (external.length) throw new Error(`有非本機請求：${external.length}`);
    console.log(`${scenario} ${label} ${width}×${height}｜提示、錯誤、答對、結算已核對，沒有連外`);
    await page.close();
  }
} finally { await browser.close(); }

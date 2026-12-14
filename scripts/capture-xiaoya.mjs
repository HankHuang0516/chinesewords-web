import { chromium } from '@playwright/test';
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
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {});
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
        const outside = await pic.evaluate(img => {
          const r = img.getBoundingClientRect();
          return r.left < 0 || r.right > window.innerWidth || r.top < 0 || r.bottom > window.innerHeight;
        });
        if (outside) throw new Error(`小芽超出畫面：${label}/${name}`);
      } else if (await pic.count()) throw new Error('修改前畫面不該有小芽');
    };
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

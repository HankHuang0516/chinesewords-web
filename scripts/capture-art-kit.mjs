import { chromium, webkit } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [url, variant, outputDir = 'docs/pr-assets/art/02'] = process.argv.slice(2);
if (!url || !['before', 'after'].includes(variant) || !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) {
  throw new Error('用法：node scripts/capture-art-kit.mjs <本機網址> before|after [輸出資料夾]');
}
const output = resolve(outputDir);
mkdirSync(output, { recursive: true });
const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8'));
const stamp = '2026-12-14T00:00:00Z';
const progress = { version: 1, chars: { 'k1-01': Object.fromEntries(lesson.groups[0].map(c => [c, {
  learnedAt: stamp, lastPracticedAt: stamp, writeCount: 0, mistakes: 0,
}])) }, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0 };
const engine = process.env.SCREENSHOT_ENGINE === 'webkit' ? webkit : chromium;
const useLocalChromium = engine === chromium && process.env.CHROMIUM_EXECUTABLE;
const browser = await engine.launch(useLocalChromium ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {});
const middle = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 });
try {
  for (const [label, width, height] of [['ipad', 1024, 768], ['mobile', 390, 844], ['portrait', 768, 1024]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: label === 'mobile', reducedMotion: 'reduce' });
    const unexpected = [];
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
      unexpected.push(route.request().url());
      return route.abort();
    });
    await page.addInitScript(p => localStorage.setItem('chinesewords-progress', JSON.stringify(p)), progress);
    async function capture(name) {
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(img => img.decode().catch(() => undefined)));
        window.scrollTo(0, 0);
      });
      if (variant === 'after') {
        const check = await page.evaluate(() => {
          const within = el => {
            const b = el.getBoundingClientRect();
            return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden';
          };
          const short = [...document.querySelectorAll('.screen button')].filter(within)
            .map(el => [el.getAttribute('aria-label') || el.textContent.trim(), el.offsetWidth, el.offsetHeight])
            .filter(([, w, h]) => w < 56 || h < 56);
          const spatial = [];
          for (const el of document.querySelectorAll('.tile[data-testid="tile"], .slot')) {
            if (!within(el)) continue;
            const css = getComputedStyle(el), rect = el.getBoundingClientRect();
            const required = el.classList.contains('tile') ? 72 : 0;
            const ruby = el.querySelector('.ruby');
            if (!ruby) continue;
            const parts = [...ruby.querySelectorAll('.ruby-char, .ruby-letter, .ruby-tone, .ruby-light')];
            const inner = parts.map(x => x.getBoundingClientRect());
            const gap = Math.min(...inner.flatMap(x => [
              x.left - rect.left - parseFloat(css.borderLeftWidth),
              rect.right - x.right - parseFloat(css.borderRightWidth),
              x.top - rect.top - parseFloat(css.borderTopWidth),
              rect.bottom - x.bottom - parseFloat(css.borderBottomWidth),
            ]));
            spatial.push({ char: el.textContent.trim(), gap: Number(gap.toFixed(2)), w: el.offsetWidth, h: el.offsetHeight, required });
          }
          const labels = [];
          const controls = document.querySelectorAll('.big-btn,.version-chip,.grade-card,.lesson-card,.chip-btn');
          for (const el of controls) {
            if (!within(el)) continue;
            const b = el.getBoundingClientRect();
            const c = getComputedStyle(el);
            const inner = [b.left + parseFloat(c.borderLeftWidth), b.top + parseFloat(c.borderTopWidth),
              b.right - parseFloat(c.borderRightWidth), b.bottom - parseFloat(c.borderBottomWidth)];
            const iter = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            for (let text = iter.nextNode(); text; text = iter.nextNode()) {
              if (!text.textContent.trim()) continue;
              if (text.parentElement.closest('[aria-hidden="true"]')) continue;
              const range = document.createRange();
              range.selectNodeContents(text);
              for (const q of range.getClientRects()) {
                if (q.width <= 0 || q.height <= 0) continue;
                const gap = Math.min(q.left - inner[0], q.top - inner[1], inner[2] - q.right, inner[3] - q.bottom);
                labels.push({ text: text.textContent.trim(), gap: Number(gap.toFixed(2)) });
              }
            }
          }
          return { short, spatial, labels, wide: document.documentElement.scrollWidth > innerWidth };
        });
        const cramped = check.spatial.filter(s => s.gap < 5.99 || s.w < s.required || s.h < s.required);
        const crampedLabels = check.labels.filter(s => s.gap < 5.99);
        if (check.short.length || check.wide || cramped.length || crampedLabels.length) {
          throw Error(`${label}/${name} ${JSON.stringify({short:check.short, wide:check.wide, cramped, crampedLabels})}`);
        }
        console.log(`${engine.name()} ${label}/${name}: targets/cells/spacing OK`, JSON.stringify(check.spatial));
      }
      if (label !== 'portrait') {
        await page.screenshot({ path: resolve(output, `${label}-${name}-${variant}.jpg`), type: 'jpeg', quality: 90, animations: 'disabled' });
      }
    }
    await page.goto(new URL('#/', url).href);
    await page.locator('[data-testid=lesson-card][data-lesson="k1-01"]').waitFor({ state: 'visible' });
    await capture('home');
    await page.locator('[data-testid=lesson-card][data-lesson="k1-01"]').click();
    await page.locator('[data-testid=station][data-char="拍"]').waitFor();
    await capture('map');
    await page.locator('[data-testid=station][data-char="拍"]').click();
    await page.getByTestId('writer-box').waitFor();
    await capture('stroke');
    await page.goto(new URL('#/lesson/k1-01', url).href);
    await page.locator('[data-testid=quiz-station][data-quiz-index="0"]').click();
    const quiz = lesson.quizzes[0];
    const drag = async char => {
      const tile = page.locator(`[data-testid=tile][data-char="${char}"]`).first();
      const slot = page.getByTestId('slot').first();
      await tile.scrollIntoViewIfNeeded();
      const a = middle(await tile.boundingBox()), b = middle(await slot.boundingBox());
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move(b.x, b.y, { steps: 12 });
      await page.mouse.up();
    };
    await drag(quiz.items[0].options.find(x => x !== quiz.items[0].answer));
    if (await page.getByTestId('hearts').getAttribute('data-hearts') !== '4') throw Error('答錯後應剩四心');
    await capture('quiz');
    for (const item of quiz.items) {
      await drag(item.answer);
      await page.getByTestId('btn-next').waitFor({ state: 'visible' });
      if (item === quiz.items[0] && variant === 'after') await capture('quiz-correct');
      await page.getByTestId('btn-next').click();
    }
    await page.getByTestId('quiz-finished').waitFor();
    if (await page.getByTestId('quiz-stars').getAttribute('data-stars') !== '2') throw Error('剩四心時應得兩星');
    await capture('result');
    if (unexpected.length) throw Error('測試遇到非本機請求');
    await page.close();
  }
} finally { await browser.close(); }

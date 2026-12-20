import { expect, test, type Page } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

async function smallControls(page: Page) {
  return page.locator('main button, main summary, main [role="button"], main a[href]').evaluateAll(elements =>
    elements.flatMap(node => {
      const { width, height } = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      if (!width || !height || style.visibility !== 'visible') return [];
      const min = node.matches('.tile') ? 72 : 56;
      return width + .05 < min || height + .05 < min
        ? [{ label: node.getAttribute('aria-label') || node.textContent?.trim(), width, height }] : [];
    }));
}

test('首頁、設定、練習與關於頁的操作區至少 56px，字卡至少 72px', async ({ page }) => {
  await unlockStoriesForTest(page, 'k1-01');
  await page.addInitScript(() => {
    speechSynthesis.getVoices = () => [];
    localStorage.removeItem('chinesewords-voice-note-seen');
  });
  const failures = [];
  for (const [route, selector] of [
    ['', '.home'],
    ['settings', '.clay-settings'],
    ['about', '.clay-about'],
    ['parent', '.clay-parent'],
    ['lesson/k1-01', '.clay-lesson-map'],
    ['lesson/k1-01/char/%E6%8B%8D/stroke', '.flow-stroke'],
    ['lesson/k1-01/char/%E6%8B%8D/word', '.flow-word'],
    ['lesson/k1-01/char/%E6%8B%8D/sentence', '.flow-sentence'],
    ['lesson/k1-01/quiz/0', '.quiz-screen'],
    ['lesson/k1-01/story', '.clay-story'],
  ]) {
    await page.goto('./#/' + route);
    await expect(page.locator(selector)).toBeVisible();
    if (selector === '.flow-sentence') await page.getByTestId('btn-scatter').click();
    const found = await smallControls(page);
    if (found.length) failures.push({ route, found });
  }
  expect(failures).toEqual([]);
});

test('關於頁家長說明的 2 秒不被拆開，且獨立置於不透明底上', async ({page}) => {
  await page.goto('./#/about');
  const time = page.locator('h2.about-hold-heading .about-hold-duration');
  await expect(time).toHaveText('2 秒');
  expect(await time.evaluate(node => getComputedStyle(node).whiteSpace)).toBe('nowrap');
  await time.scrollIntoViewIfNeeded();
  const digit = await time.boundingBox();
  expect(digit).not.toBeNull();
  expect(await page.evaluate(({x,y,width,height}) => document.elementFromPoint(x + width/2, y + height/2)?.matches('.about-hold-duration'), digit!)).toBe(true);
});

test('故事書每頁注音、聲調和漢字留在同一頁內且不重疊', async ({ page }) => {
  await unlockStoriesForTest(page, 'k1-01', 'k1b-08');
  for (const lesson of ['k1-01', 'k1b-08']) {
    await page.goto('./#/lesson/' + lesson + '/story');
    const words = page.locator('.clay-story .story-words');
    const failures: unknown[] = [];
    for (let i=0; i<5; i++) {
      await expect(page.getByTestId('story-page')).toHaveAttribute('data-page', String(i));
      failures.push(...await words.evaluate((el, i) => {
        const outer = el.getBoundingClientRect();
        const nodes = Array.from(el.querySelectorAll<HTMLElement>('.ruby-char, .ruby-letter, .ruby-tone, .ruby-light'));
        const r = nodes.map(node => ({node, box:node.getBoundingClientRect()}));
        const edge = 5.5;
        const overlaps = (a: DOMRect, b: DOMRect) => Math.min(a.right,b.right) - Math.max(a.left,b.left) > 0.6 &&
          Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top) > 0.6;
        return r.flatMap(({node, box}, j) =>
          box.left < outer.left + edge || box.right > outer.right - edge ||
          box.top < outer.top + edge || box.bottom > outer.bottom - edge ||
          r.slice(j+1).some(other => overlaps(box, other.box))
            ? [{page:i+1, glyph: node.textContent, box:box.toJSON(), outer:outer.toJSON()}] : []);
      }, i));
      const next = page.getByTestId('btn-next-page');
      if (!(await next.count())) break;
      await next.click();
    }
    expect(failures, lesson).toEqual([]);
  }
});

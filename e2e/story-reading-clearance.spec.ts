import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';
import { turnToLastPart, turnToStoryPage, unlockStoriesForTest } from './story-progress-fixture';

async function openPageFour(page: Page) {
  const lesson = 'nani-g3-b-l06';
  await unlockStoriesForTest(page, lesson);
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
  });
  await page.goto(`./#/lesson/${lesson}/story`);
  const story = page.getByTestId('story-page');
  await turnToStoryPage(page, 3);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return story;
}

/** 長的一頁分好幾段：翻到看得到這個字的那一段。 */
async function showChar(page: Page, char: string) {
  for (let i = 0; i < 20; i++) {
    const visible = await page.evaluate((c) => {
      const win = document.querySelector('.story-window')!.getBoundingClientRect();
      return [...document.querySelectorAll('.story-words .ruby')].some((el) => {
        const r = el.getBoundingClientRect();
        return el.querySelector('.ruby-char')!.textContent === c && r.top >= win.top - 1 && r.bottom <= win.bottom + 1;
      });
    }, char);
    if (visible) return;
    await page.getByTestId('btn-next-page').click();
  }
}

function zhuyinOf(page: Page, story: Locator, char: RegExp) {
  return story.locator('.ruby').filter({ has: page.locator('.ruby-char', { hasText: char }) }).locator('.ruby-zhuyin');
}

async function expectUncovered(page: Page, ruby: Locator, overlay: Locator, info: TestInfo) {
  await ruby.scrollIntoViewIfNeeded();
  await expect(ruby).toBeInViewport({ ratio: 1 });
  await expect(overlay).toBeVisible();
  // Hit testing can miss decorative overlays using pointer-events:none,
  // so compare the pixels in the ruby glyph area with and without them.
  const screenshot = () => ruby.screenshot({ animations: 'disabled', scale: 'css' });
  const visible = await screenshot();
  await overlay.evaluate(el => { el.style.visibility = 'hidden'; });
  const hidden = await screenshot();
  await overlay.evaluate(el => { el.style.removeProperty('visibility'); });
  await info.attach('注音：正常顯示', { body: visible, contentType: 'image/png' });
  await info.attach('注音：暫時隱藏裝飾作對照', { body: hidden, contentType: 'image/png' });

  const changed = await page.evaluate(async sources => {
    async function pixels(src: string) {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const cvs = document.createElement('canvas');
      cvs.width = img.width;
      cvs.height = img.height;
      const ctx = cvs.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, img.width, img.height).data;
    }
    const [on, off] = await Promise.all(sources.map(pixels));
    if (on.length !== off.length) return -1;
    let changed = 0;
    for (let i = 0; i < on.length; i += 4) {
      if (on[i] !== off[i] || on[i + 1] !== off[i + 1] || on[i + 2] !== off[i + 2]) changed++;
    }
    return changed;
  }, [visible.toString('base64'), hidden.toString('base64')]);
  expect(changed, '覆蓋物不能改變注音框內任何像素').toBe(0);
}

test('故事頁的睡籃不遮住「歡」的注音筆畫', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const story = await openPageFour(page);
  await showChar(page, '歡');
  const basket = page.locator('img.r3-story-sleeping');
  await basket.evaluate((img: HTMLImageElement) => img.decode());
  await expectUncovered(page, zhuyinOf(page, story, /^歡$/), basket, info);
});

test('320px 故事書翻頁標籤不遮住「跳」的注音筆畫', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const story = await openPageFour(page);
  await showChar(page, '跳');
  const next = page.getByTestId('btn-next-page');
  const prev = page.getByTestId('btn-prev-page');
  const label = next.getByText('下一頁', { exact: true });
  await expectUncovered(page, zhuyinOf(page, story, /^跳$/), label, info);
  const clearance = await story.evaluate(book => {
    const picture = book.querySelector('.story-pic img')!.getBoundingClientRect();
    const left = book.querySelector('.r3-story-prev .r4-story-turn-label')!.getBoundingClientRect();
    const right = book.querySelector('.r3-story-next .r4-story-turn-label')!.getBoundingClientRect();
    return Math.min(left.left, innerWidth - right.right, picture.left - left.right, right.left - picture.right);
  });
  expect(clearance).toBeGreaterThanOrEqual(6);
  while (Number(await story.getAttribute('data-part')) > 0) await prev.click();
  await prev.click();
  await expect(story).toHaveAttribute('data-page', '2');
  // 往回翻，先看到上一頁的最後一段
  expect(Number(await story.getAttribute('data-part'))).toBe(Number(await story.getAttribute('data-parts')) - 1);
  await next.click();
  await expect(story).toHaveAttribute('data-page', '3');
  await turnToStoryPage(page, 4);
  await turnToLastPart(page);
  await expect(page.getByTestId('btn-course-complete')).toBeInViewport({ ratio: 1, timeout: 60000 });
  await expect(page.getByTestId('btn-back-map')).toBeInViewport({ ratio: 1 });
});

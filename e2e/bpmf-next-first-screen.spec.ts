import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// 看板 #778：下一步類按鈕首屏完整可見、底距 >= 16、高度 >= 56。
// CI 專案只跑 390x844 / 1024x768，這裡逐一 setViewportSize 覆蓋共用設計手冊與驗收六尺寸，
// 含曾連續退回的 1280x800，及手機指定可視高度 390x700、412x730。
const SIZES = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 390, height: 700 },
  { width: 412, height: 730 },
  { width: 1280, height: 800 },
] as const;

const lesson: { chars: { char: string }[] } = JSON.parse(
  readFileSync(new URL('../public/content/bpmf-01.json', import.meta.url), 'utf8'),
);
const learned = Object.fromEntries(
  lesson.chars.map((c) => [
    c.char,
    {
      learnedAt: '2026-12-22T00:00:00.000Z',
      writeCount: 1,
      mistakes: 0,
      lastPracticedAt: '2026-12-22T00:00:00.000Z',
    },
  ]),
);
const progress = (chars: Record<string, unknown>) =>
  JSON.stringify({
    version: 1,
    chars,
    quizStars: {},
    quizMistakes: [],
    storyRead: {},
    totalSeconds: 0,
  });

async function seed(page: Page, chars: Record<string, unknown>, hash: string) {
  await page.evaluate(
    ([p, h]) => {
      localStorage.setItem('bpmf-progress-qa', p);
      localStorage.setItem('bpmf-voice-note-seen-qa', '1');
      location.hash = h;
    },
    [progress(chars), hash] as const,
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.evaluate((h) => {
    location.hash = h;
  }, hash);
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function expectFirstScreen(page: Page, selector: string, size: (typeof SIZES)[number]) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, `${selector} @${size.width}x${size.height}`).not.toBeNull();
  const bottom = box!.y + box!.height;
  expect(box!.y, `${selector} top @${size.width}x${size.height}`).toBeGreaterThanOrEqual(-0.5);
  expect(bottom, `${selector} bottom @${size.width}x${size.height}`).toBeLessThanOrEqual(size.height + 0.5);
  expect(size.height - bottom, `${selector} bottomGap @${size.width}x${size.height}`).toBeGreaterThanOrEqual(15.5);
  expect(box!.height, `${selector} height @${size.width}x${size.height}`).toBeGreaterThanOrEqual(56);
  return bottom;
}

test('下一步類按鈕六尺寸首屏完整可見（360x640/390x844/360x740/390x700/412x730/1280x800）', async ({ page }) => {
  await page.goto('./?qa=1#/');
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await seed(page, {}, '#/lesson/bpmf-01');
    await page.waitForSelector('.clay-map-next', { timeout: 30_000 });
    await page.waitForTimeout(400);
    await expectFirstScreen(page, '.clay-map-next', size);

    await seed(page, {}, '#/lesson/bpmf-01/char/%E3%84%85/image');
    await page.waitForSelector('[data-testid="btn-next"]', { timeout: 30_000, state: 'attached' });
    await page.waitForTimeout(400);
    await expectFirstScreen(page, '[data-testid="btn-next"]', size);

    await seed(page, { 'bpmf-01': learned }, '#/lesson/bpmf-01/quiz/0');
    await page.waitForSelector('[data-testid="btn-next"]', { timeout: 30_000, state: 'attached' });
    await page.waitForTimeout(600);
    await expectFirstScreen(page, '[data-testid="btn-next"]', size);

    await seed(page, { 'bpmf-01': learned }, '#/lesson/bpmf-01/picquiz/0');
    await page.waitForSelector('[data-testid="btn-picquiz-next"]', { timeout: 30_000, state: 'attached' });
    await page.waitForTimeout(600);
    await expectFirstScreen(page, '[data-testid="btn-picquiz-next"]', size);
  }
});

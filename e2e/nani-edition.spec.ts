import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { LessonIndex } from '../src/data/types';

const edition = (id: string) => `[data-testid="version-chip"][data-version="${id}"]`;
const card = (id: string) => `[data-testid="lesson-card"][data-lesson="${id}"]`;
const nani = ['nani-g1-a-l01', 'nani-g1-b-l12'];
const shippedIndex = JSON.parse(readFileSync(new URL('../public/content/index.json', import.meta.url), 'utf8')) as LessonIndex;
const publishedNaniIds = shippedIndex.grades
  .filter(grade => grade.open)
  .flatMap(grade => grade.terms.flatMap(term => term.lessons))
  .filter(lesson => lesson.publisher === 'nani')
  .map(lesson => lesson.id);

async function expectNaniHome(page: Page) {
  await expect(page.locator(edition('n'))).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.getByTestId('lesson-card').evaluateAll(cards =>
    cards.map(element => element.getAttribute('data-lesson')),
  )).toEqual(publishedNaniIds);
}


test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
});

test('南一上下學期入口切換正確，重整與返回仍保留所選版本', async ({ page }, info) => {
  await page.goto('./#/');
  await expect(page.locator(card('k1-00'))).toBeVisible();
  await page.locator(edition('n')).click();
  expect(publishedNaniIds).toEqual(expect.arrayContaining(nani));
  await expectNaniHome(page);
  await page.reload();
  await expectNaniHome(page);
  for (const id of nani) {
    await page.locator(card(id)).click();
    await expect(page).toHaveURL(new RegExp('#/lesson/' + id + '$'));
    await expect(page.getByTestId('station').first()).toBeVisible();
    if (process.env.QA_SHOTS && id === nani[0]) {
      await page.screenshot({ path: `${process.env.QA_SHOTS}/nani-map-${info.project.name}.jpg`, type: 'jpeg', quality: 77 });
    }
    await page.goBack();
    await expectNaniHome(page);
  }
});

async function seedHanlinSelection(page: Page) {
  const fixture = './qa-edition-fixture';
  await page.route('**/qa-edition-fixture', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>QA</title>' }));
  await page.goto(fixture);
  await page.evaluate(() => localStorage.setItem('chinesewords-version', 'h'));
}

test('翰林已開放的舊存檔重整後保留版本，可從課卡進地圖', async ({ page }, info) => {
  await seedHanlinSelection(page);
  await page.goto('./#/');
  const hanlin = page.locator(edition('h'));
  const firstLesson = page.locator(card('hanlin-g1-a-l01'));
  await expect(hanlin).toBeEnabled();
  await expect(hanlin).toHaveAttribute('aria-pressed', 'true');
  await expect(firstLesson).toBeVisible();
  await expect(page.locator(card('k1-00'))).toHaveCount(0);
  if (process.env.QA_SHOTS) {
    await page.screenshot({ path: `${process.env.QA_SHOTS}/hanlin-home-${info.project.name}.jpg`, type: 'jpeg', quality: 77 });
  }
  await page.reload();
  await expect(hanlin).toHaveAttribute('aria-pressed', 'true');
  await firstLesson.click();
  await expect(page).toHaveURL(/#\/lesson\/hanlin-g1-a-l01$/);
  await expect(page.getByTestId('station').first()).toBeVisible();
});

test('舊存檔指向鎖定的翰林，回康軒而不是空課表', async ({ page }) => {
  await seedHanlinSelection(page);
  let intercepted = false;
  await page.route('**/content/index.json', async route => {
    const response = await route.fetch();
    const live = await response.json() as LessonIndex;
    const lockedVersion = live.versions.find(version => version.id === 'h');
    expect(lockedVersion, 'fixture must model a version present in the manifest').toBeDefined();
    const adjusted: LessonIndex = {
      ...live,
      versions: live.versions.map(version => version.id === 'h' ? { ...version, open: false } : version),
      grades: live.grades.map(grade => ({
        ...grade,
        terms: grade.terms.map(term => ({
          ...term,
          lessons: term.lessons.filter(lesson => lesson.publisher !== 'hanlin'),
        })),
      })),
    };
    intercepted = true;
    await route.fulfill({ response, json: adjusted });
  });
  await page.goto('./#/');
  await expect(page.locator(edition('h'))).toBeDisabled();
  expect(intercepted, '已攔截並套用鎖定版教材').toBe(true);
  await expect(page.locator(edition('h'))).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator(edition('k'))).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(card('k1-00'))).toBeVisible();
  await expect(page.locator(card('hanlin-g1-a-l01'))).toHaveCount(0);
});

test('南一上下學期地圖不請求不存在的預載錄音', async ({ page }) => {
  const failedAudio: string[] = [];
  const isVoice = (url: string) => /\/voice\/.+\.mp3(?:\.b64)?(?:[?#]|$)/.test(url);
  page.on('response', response => {
    const type = response.headers()['content-type'] ?? '';
    // Preview may serve SPA HTML for missing assets; that is not a recording either.
    if (isVoice(response.url()) && (response.status() >= 400 || type.includes('text/html'))) {
      failedAudio.push(`${response.status()} ${type} ${new URL(response.url()).pathname}`);
    }
  });

  await page.goto('./#/');
  await page.locator(edition('n')).click();
  for (const id of ['nani-g1-a-l01', 'nani-g1-b-l01']) {
    const index = page.waitForResponse(response => response.url().endsWith(`/voice/${id}/index.json`));
    await page.locator(card(id)).click();
    await expect(page.getByTestId('station').first()).toBeVisible();
    expect((await index).ok()).toBe(true);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.goBack();
    await expect(page.locator(edition('n'))).toHaveAttribute('aria-pressed', 'true');
  }
  expect(failedAudio).toEqual([]);
});

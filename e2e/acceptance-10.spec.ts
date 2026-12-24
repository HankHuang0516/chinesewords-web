import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8')) as Lesson;
const dense = JSON.parse(readFileSync('public/content/k1b-03.json', 'utf8')) as Lesson;

const progressKey = 'chinesewords-progress';
const learned = (chars: string[]) => Object.fromEntries(chars.map(char => [char, {
  learnedAt: '2026-12-14T09:00:00Z', writeCount: 2, mistakes: 3, lastPracticedAt: '2026-12-14T09:00:00Z',
}]));
async function seed(page: Page, value: object) {
  await page.addInitScript(({ key, value }) => {
    localStorage.setItem(key, JSON.stringify({ version: 1, ...value }));
    localStorage.setItem('chinesewords-voice-note-seen', '1');
  }, { key: progressKey, value });
}

test('測驗深連結套用與地圖相同的分組解鎖規則', async ({ page }) => {
  await seed(page, { chars: { [lesson.id]: learned(lesson.groups[0]) } });
  await page.goto('./#/lesson/k1-01/quiz/1');
  await expect(page.getByTestId('locked-quiz')).toBeVisible();
  await expect(page.getByTestId('tile')).toHaveCount(0);
  await page.getByRole('button', { name: '回地圖' }).click();
  await expect(page.getByTestId('quiz-station').nth(1)).toBeDisabled();
  await page.getByTestId('quiz-station').first().click();
  await expect(page.getByTestId('quiz-progress')).toBeVisible();
  await page.goto('./#/lesson/k1-01/quiz/9');
  await expect(page.getByTestId('locked-quiz')).toBeVisible();
});

test('首頁、課程卡與地圖使用同一測驗星數，完成生字只改字數', async ({ page }) => {
  await seed(page, { chars: { [lesson.id]: learned(['拍']) }, quizStars: { 'k1-00': [2, 3] } });
  await page.goto('./#/');
  await expect(page.getByTestId('home-quiz-stars')).toContainText('5 顆星');
  const one = page.locator('[data-lesson="k1-01"]');
  await expect(one.getByTestId('card-star-count')).toHaveText('0 顆星');
  await expect(one.getByTestId('card-star-count').locator('[data-art-id="ui/star-empty"]')).toBeVisible();
  await expect(one.locator('.lesson-count')).toHaveText('1/9');
  const zero = page.locator('[data-lesson="k1-00"]');
  await expect(zero.getByTestId('card-star-count')).toHaveText('5 顆星');
  await zero.click();
  await expect(page.getByTestId('map-star-slots')).toHaveAttribute('aria-label', '本課已得 5 顆星');
});

test('家長頁單課資料不被其他課載入阻塞；顯示紀錄及清除確認', async ({ page }, info) => {
  const sample = lesson.quizzes[0].items[0];
  await seed(page, { chars: { [lesson.id]: learned(['拍']) }, quizStars: { [lesson.id]: [2] }, totalSeconds: 380,
    quizMistakes: [{ lessonId: lesson.id, quizIndex: 0, itemIndex: 0, chose: '花', at: '2026-12-14T09:00:00Z' }] });
  await page.route('**/content/k1-00.json', route => route.fulfill({ status: 503, body: '{}' }));
  await page.goto('./#/parent');
  await expect(page.getByTestId('parent-group-toggle').first()).toBeVisible();
  for (const g of await page.getByTestId('parent-group-toggle').all()) await g.click();
  const row = page.locator('[data-testid="parent-lesson"][data-lesson="k1-01"]');
  await expect(row).toContainText('完成 1／9 個字', {timeout: 3500});
  await expect(row).toContainText('測驗1：2 顆星');
  const records = row.getByRole('list', { name: '逐字練習紀錄' });
  const written = records.getByRole('listitem').filter({
    has: page.getByText('拍', { exact: true }),
  });
  await expect(written).toHaveCount(1);
  await expect(written.locator('dt')).toHaveText(['描寫次數', '錯幾筆', '最後練習']);
  await expect(written.locator('dd')).toHaveText(['2', '3', '2026/12/14']);
  const blank = sample.sentence.slice(0, sample.blank) + '＿' + sample.sentence.slice(sample.blank + 1);
  await expect(row.getByTestId('parent-mistake')).toContainText(blank);
  await expect(row.getByTestId('parent-mistake')).toContainText('選了「花」');
  await expect(page.getByTestId('parent-total-time')).toContainText('6 分');
  if (process.env.CLAY10_ACCEPT_SHOTS && ['ipad','mobile'].includes(info.project.name)) {
    await row.evaluate(el => el.scrollIntoView({block:'start'}));
    await page.screenshot({path: `${process.env.CLAY10_ACCEPT_SHOTS}/parent-${info.project.name}.jpg`, type:'jpeg', quality:86});
  }
  await page.getByTestId('btn-clear-progress').click();
  await expect(row).toContainText('完成 1／9 個字');
  await page.getByRole('button', { name: '不要', exact:true }).click();
  await expect(row).toContainText('完成 1／9 個字');
  await page.getByTestId('btn-clear-progress').click();
  await page.getByTestId('btn-clear-confirm').click();
  await expect(row).toContainText('完成 0／9 個字');
  await expect(row.getByTestId('parent-mistake')).toHaveCount(0);
});

test('學習時間切換前景結算，背景停留不計入', async ({ page }) => {
  const start = Date.parse('2026-12-15T10:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start + 60_000);
  await page.goto('./#/parent');
  await expect(page.getByTestId('parent-total-time')).toBeVisible();
  const set = (v: boolean) => page.evaluate(visible => {
    Object.defineProperty(document, 'visibilityState', { configurable:true, value: visible ? 'visible' : 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  }, v);
  const n = () => page.evaluate(() => Number(JSON.parse(localStorage.getItem('chinesewords-progress') || '{}').totalSeconds) || 0);
  await page.clock.runFor(3500);
  await set(false);
  expect(await n()).toBe(3);
  await page.clock.runFor(20_000);
  expect(await n()).toBe(3);
  await set(true);
  await page.clock.runFor(2700);
  await set(false);
  expect(await n()).toBe(6);
});

test('故事書回密集地圖定位原站，瀏覽器上一頁與畫面返回保留正確歷史', async ({ page }) => {
  await seed(page, { chars: { [dense.id]: learned(dense.chars.map(c=>c.char)) }, quizStars: { [dense.id]: dense.quizzes.map(()=>3) } });
  await page.goto(`./#/lesson/${dense.id}/story`);
  await page.getByRole('button', { name: '回地圖' }).click();
  await expect(page).toHaveURL(new RegExp(`#/lesson/${dense.id}$`));
  await expect(page.getByTestId('story-station')).toBeInViewport({ ratio:1 });
  await expect(page.getByTestId('story-station')).toBeFocused();
  await page.getByTestId('story-station').click();
  await page.goBack();
  await expect(page.getByTestId('story-station')).toBeInViewport({ ratio:1 });
});

test('下一課地圖返回獎盃頁；完成後主動回首頁從頂端開始', async ({ page }) => {
  await seed(page, { chars: { [dense.id]: learned(dense.chars.map(c => c.char)) },
    quizStars: { [dense.id]: dense.quizzes.map(() => 3) }, storyRead: { [dense.id]: true } });
  await page.goto('./#/');
  await page.locator('[data-lesson="k1b-03"]').click();
  await page.getByTestId('story-station').click();
  const nextPage = page.getByTestId('btn-next-page');
  for (let i=1; i<dense.story.pages.length; i++) await nextPage.click();
  await page.getByTestId('btn-course-complete').click();
  await page.getByRole('button', {name:'下一課'}).click();
  await page.goBack();
  await expect(page.getByTestId('course-finished')).toBeVisible();
  await page.getByRole('button', {name:'下一課'}).click();
  await page.getByRole('button', {name:'返回上一步'}).click();
  await expect(page.getByTestId('course-finished')).toBeVisible();
  await page.getByRole('button', {name:'回首頁'}).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.getByRole('heading', {name:'國小認字寫字'})).toBeInViewport({ratio:1});
});

test('從地圖開故事再用瀏覽器返回，原站仍取回鍵盤焦點', async ({ page }) => {
  await seed(page, { chars: { [dense.id]: learned(dense.chars.map(c => c.char)) },
    quizStars: { [dense.id]: dense.quizzes.map(() => 3) } });
  await page.goto(`./#/lesson/${dense.id}`);
  const story = page.getByTestId('story-station');
  await story.click();
  await expect(page.getByTestId('story-page')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`#/lesson/${dense.id}$`));
  await expect(story).toBeFocused();
  await expect(story).toBeInViewport({ ratio: 1 });
});

test('從別課故事開地圖，不會把新課的故事站誤當返回點', async ({ page }) => {
  const all = [dense, lesson];
  await seed(page, { chars: Object.fromEntries(all.map(l => [l.id, learned(l.chars.map(c => c.char))])),
    quizStars: Object.fromEntries(all.map(l => [l.id, l.quizzes.map(() => 3)])) });
  await page.goto(`./#/lesson/${lesson.id}/story`);
  await expect(page.getByTestId('story-page')).toBeVisible();
  await page.evaluate(id => location.hash = `/lesson/${id}`, dense.id);
  const story = page.getByTestId('story-station');
  await expect(story).toBeEnabled();
  // Wait through the deferred scroll/focus effect before checking its absence.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect(story).not.toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

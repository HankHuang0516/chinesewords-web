import { BACK_BURST_MS } from '../src/navigation/back-burst';
import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test, type Page } from '@playwright/test';

const map = '#/lesson/k1-01';
const char = `${map}/char/%E6%8B%8D`;
const card = (id: string) => `[data-testid="lesson-card"][data-lesson="${id}"]`;

async function fill(page: Page, text: string) {
  for (const c of text) {
    await page.locator(`[data-testid="tile"][data-char="${c}"]`).first().click();
    // 看板 #998：單空格點卡直接填入，不必再點空格。
    const empty = page.locator('[data-testid="slot"]:not([data-filled="true"])').first();
    if (await empty.count()) await empty.click({ timeout: 1000 }).catch(() => {});
  }
}

test('課程與關於返回首頁，保留原本位置，並且不多推一筆歷史', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("chinesewords-voice-note-seen", "1"));
  await page.goto('./#/');
  const target = page.locator(card('k1b-03'));
  await target.scrollIntoViewIfNeeded();
  const initial = await page.evaluate(() => scrollY);
  expect(initial).toBeGreaterThan(100);
  await target.click();
  await expect(page).toHaveURL(/#\/lesson\/k1b-03$/);
  await page.getByRole('button',{ name:'回首頁' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(initial);

  const about = page.getByTestId('btn-about');
  await about.scrollIntoViewIfNeeded();
  const aboutOffset = await page.evaluate(() => scrollY);
  await about.click();
  await expect(page).toHaveURL(/#\/about$/);
  await page.getByRole('button',{ name:'回首頁' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(aboutOffset);

  await page.locator(card('k1-01')).click();
  await page.locator('[data-testid="station"][data-char="拍"]').click();
  await expect(page).toHaveURL(/\/stroke$/);
  await page.getByTestId('btn-flow-back').click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  // 刻意再退一次；0.3 秒內的第二下會當成連按，留在地圖。
  await page.waitForTimeout(BACK_BURST_MS + 50);
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
});

test('拼句返回原來的最後一個詞，保留完成狀態', async ({ page }) => {
  // #905：用「手」（拼詞 拍手/左手、拼句 拍拍手，未被跨關去重）驗返回；
  // 「拍」拼句與拼詞同題照 Hank #407 不重出、直接回地圖，進不了拼句關。
  const hand = `${map}/char/${encodeURIComponent('手')}`;
  await page.goto(`./${hand}/word`);
  const next = page.getByTestId('btn-next');
  await fill(page, '拍手');
  await next.click();
  await expect(page.getByTestId('slot')).toHaveCount(2);
  await fill(page, '左手');
  await next.click();
  await expect(page).toHaveURL(/\/sentence$/);
  await page.getByTestId('btn-scatter').click();
  await page.getByTestId('btn-flow-back').click();
  await expect(page).toHaveURL(/\/word$/);
  await expect(page.locator('[data-testid="slot"][data-filled="true"]')).toHaveCount(2);
  await expect(next).toBeEnabled();
});

test('小測驗進行中，畫面和瀏覽器返回都先確認，取消保留題目', async ({ page }) => {
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto('./#/');
  await page.locator(card('k1-01')).click();
  await page.evaluate(() => { location.hash += '/quiz/0'; });
  await page.getByTestId('btn-next').waitFor();
  const slot = page.getByTestId('slot');
  await fill(page, (await slot.getAttribute('data-expected'))!);
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  let prompts = 0;
  page.on('dialog', async dialog => {
    expect(dialog.message()).toBe('要離開嗎？這一輪不會記分');
    prompts += 1;
    if (prompts < 3) await dialog.dismiss(); else await dialog.accept();
  });
  await page.getByRole('button', {name:'回地圖'}).click();
  await expect.poll(() => prompts).toBe(1);
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  await page.evaluate(() => history.back());
  await expect.poll(() => prompts).toBe(2);
  await expect(page).toHaveURL(/\/quiz\/0$/);
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  await page.getByRole('button', {name:'回地圖'}).click();
  await expect.poll(() => prompts).toBe(3);
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
});

test('直接開拼句：退到地圖後，瀏覽器上一頁回入口而非筆順', async ({ page }) => {
  const entry = 'http://127.0.0.1:4200/entrance';
  await page.route(entry, route => route.fulfill({ contentType: 'text/html', body: '<title>入口</title><p>入口</p>' }));
  await page.goto(entry);
  await page.goto(`./${char}/sentence`);
  const length = await page.evaluate(() => history.length);
  for (const route of [`${char}/word`, `${char}/stroke`, map]) {
    await page.getByTestId('btn-flow-back').click();
    await expect.poll(() => new URL(page.url()).hash).toBe(route);
  }
  await page.goBack();
  await expect(page).toHaveURL(entry, { timeout: 3_000 });
  await expect.poll(() => page.evaluate(() => history.length)).toBe(length);
});

test('已有前進紀錄：返回地圖後不能前進重開學習畫面', async ({ page }) => {
  await page.goto(`./${char}/stroke`);
  await page.getByTestId('writer-box').waitFor();
  // Create a real forward entry from the same app document.
  await page.evaluate(() => { location.hash = location.hash.replace('/stroke', '/word'); });
  await page.getByTestId('tile').first().waitFor();
  await page.goBack();
  await page.getByTestId('writer-box').waitFor();
  await page.getByTestId('btn-flow-back').click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await page.goForward({ waitUntil: 'commit', timeout: 3_000 });
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/, { timeout: 3_000 });
});

test('直接開拼詞再進拼句：逐步退回地圖後不重開已退出的拼詞', async ({ page }) => {
  const entry = 'http://127.0.0.1:4200/entrance';
  await page.route(entry, route => route.fulfill({ contentType: 'text/html', body: '<title>入口</title><p>入口</p>' }));
  await page.goto(entry);
  // #905：同上改用「手」，拼句未被跨關去重、照流程進得了拼句關驗逐步退回。
  const hand = `${map}/char/${encodeURIComponent('手')}`;
  await page.goto(`./${hand}/word`);
  await fill(page, '拍手');
  await page.getByTestId('btn-next').click();
  await fill(page, '左手');
  await page.getByTestId('btn-next').click();
  await expect(page).toHaveURL(/\/sentence$/);
  for (const route of [`${hand}/word`, `${hand}/stroke`, map]) {
    await page.getByTestId('btn-flow-back').click();
    await expect.poll(() => new URL(page.url()).hash).toBe(route);
  }
  await page.goBack();
  await expect(page).toHaveURL(entry, { timeout: 3_000 });
});

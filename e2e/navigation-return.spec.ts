import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test, type Page } from '@playwright/test';

const map = '#/lesson/k1-01';
const char = `${map}/char/%E6%8B%8D`;
const card = (id: string) => `[data-testid="lesson-card"][data-lesson="${id}"]`;

async function fill(page: Page, text: string) {
  for (const c of text) {
    await page.locator(`[data-testid="tile"][data-char="${c}"]`).first().click();
    await page.locator('[data-testid="slot"]:not([data-filled="true"])').first().click();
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
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
});

test('拼句返回原來的最後一個詞，保留完成狀態', async ({ page }) => {
  await page.goto(`./${char}/word`);
  const next = page.getByTestId('btn-next');
  await fill(page, '拍手');
  await next.click();
  await expect(page.getByTestId('slot')).toHaveCount(3);
  await fill(page, '拍一拍');
  await next.click();
  await expect(page).toHaveURL(/\/sentence$/);
  await page.getByTestId('btn-scatter').click();
  await page.getByTestId('btn-flow-back').click();
  await expect(page).toHaveURL(/\/word$/);
  await expect(page.locator('[data-testid="slot"][data-filled="true"]')).toHaveCount(3);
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

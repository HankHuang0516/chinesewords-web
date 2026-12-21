import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const memoryCards: { level: string; symbol: string; art: string; slogan: string; shape: string }[] =
  JSON.parse(readFileSync(new URL('../src/data/bpmf-image-memory.json', import.meta.url), 'utf8'));

// 看板 #735：每關符號先進圖像站（記憶卡＋口訣），下一步才筆順；返回鏈 筆順→圖像站→地圖。
test('第1關ㄅ先圖像站再筆順，返回回圖像站', async ({ page }) => {
  await page.goto('./#/lesson/bpmf-01/char/' + encodeURIComponent('ㄅ') + '/image');
  const card = page.getByTestId('image-memory');
  await expect(card).toBeVisible();
  await expect(card.locator('img').first()).toHaveAttribute('data-art-id', 'bpmf-memory/01');
  await expect(card.locator('img').first()).toHaveAttribute('src', /bpmf-memory\/\d+\.webp$/);
  await expect(card).toContainText('爸爸舉手，ㄅㄅㄅ');
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('writer-box')).toBeVisible();
  await page.getByTestId('btn-flow-back').click();
  await expect(page.getByTestId('image-memory')).toBeVisible();
});

test('第10關ㄦ圖像站圖檔與口訣正確', async ({ page }) => {
  await page.goto('./#/lesson/bpmf-10/char/' + encodeURIComponent('ㄦ') + '/image');
  const card = page.getByTestId('image-memory');
  await expect(card).toBeVisible();
  await expect(card.locator('img').first()).toHaveAttribute('data-art-id', 'bpmf-memory/37');
  await expect(card.locator('img').first()).toHaveAttribute('src', /bpmf-memory\/\d+\.webp$/);
  await expect(card).toContainText('耳朵聽聽，ㄦㄦㄦ');
});

// 看板 #735：首頁捲600進圖像站再返回，scrollY精確還原（語音提示延遲插入不得推移）
test('返回首頁 scrollY 精確還原 600', async ({ page }) => {
  await page.goto('./?qa=1');
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(600);
  await page.evaluate(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-testid="lesson-card"]')];
    (els.find((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < 800; }) || els[0]).click();
  });
  await expect(page).toHaveURL(/#\/lesson\/bpmf-\d+$/);
  const station = page.locator('[data-testid="station"][data-char]:enabled').first();
  await expect(station).toBeVisible();
  const symbol = await station.getAttribute('data-char');
  expect(symbol).toBeTruthy();
  await station.click();
  await expect(page.getByTestId('image-memory')).toBeVisible();
  expect(decodeURIComponent(new URL(page.url()).hash).endsWith('/char/' + symbol + '/image')).toBe(true);
  await page.goBack();
  await expect(page).toHaveURL(/#\/lesson\/bpmf-\d+$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/?$/);
  // 保留延遲語音提示出現後的驗證，避免只檢查初次還原。
  await page.waitForTimeout(1800);
  expect(await page.evaluate(() => scrollY)).toBe(600);
});

// 看板 #735 退修：拼詞站拼讀提示出現後 opacity 淡出（ㄅ words 空也顯示），淡出後不擋操作
test('拼詞站拼讀提示淡出', async ({ page }) => {
  await page.goto('./?qa=1#/lesson/bpmf-01/char/' + encodeURIComponent('ㄅ') + '/word');
  const hint = page.getByTestId('blend-hint');
  await expect(hint).toBeVisible();
  await expect(hint).toContainText('爸爸舉手，ㄅㄅㄅ');
  const opacity = () => hint.evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(await opacity()).toBeGreaterThan(0.9);
  await page.waitForTimeout(4600);
  expect(await opacity()).toBeLessThan(0.05);
  expect(await hint.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  await expect(page.getByTestId('btn-next')).toBeEnabled();
});

// Check each authored card in the built app instead of assuming that an art
// manifest entry guarantees a decodable image or a usable small-screen layout.
const memoryLevels = new Set(memoryCards.map(card => card.level));
expect(memoryCards).toHaveLength(37);
expect(new Set(memoryCards.map(card => card.symbol)).size).toBe(37);
expect(memoryLevels.size).toBe(10);
for (const level of memoryLevels) {
  test(`圖像記憶全卡 ${level}：圖檔、文字、控制項可用`, async ({ page }, info) => {
    if (info.project.name === 'mobile') {
      await page.setViewportSize({ width: 320, height: 568 });
    }
    for (const { symbol, art, slogan, shape } of memoryCards.filter(card => card.level === level)) {
      await test.step(symbol, async () => {
        await page.goto('./#/lesson/' + level + '/char/' + encodeURIComponent(symbol) + '/image');
        const card = page.getByTestId('image-memory');
        await expect(card).toBeVisible();
        const image = card.locator('img').first();
        await expect(image).toHaveAttribute('data-art-id', art);
        await expect.poll(() => image.evaluate((img: HTMLImageElement) =>
          img.complete && img.naturalWidth > 0), { timeout: 2500, message: `圖檔可解碼：${art}` }).toBe(true);
        await expect(card.getByText(slogan, { exact: true })).toBeVisible();
        await expect(card.getByText(shape, { exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
        for (const control of [card.getByTestId('btn-memory-say'), page.getByTestId('btn-next')]) {
          await expect(control).toBeEnabled();
          // Trial clicks scroll and verify pointer actionability without playing audio.
          await expect(async () => {
            await control.click({ trial: true, timeout: 750 });
            await expect(control).toBeInViewport({ ratio: 0.99, timeout: 750 });
          }).toPass({ timeout: 5000 });
          const box = await control.boundingBox();
          expect(box?.width).toBeGreaterThanOrEqual(44);
          expect(box?.height).toBeGreaterThanOrEqual(44);
        }
      });
    }
  });
}

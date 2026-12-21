import { expect, test } from '@playwright/test';

// 看板 #735：每關符號先進圖像站（記憶卡＋口訣），下一步才筆順；返回鏈 筆順→圖像站→地圖。
test('第1關ㄅ先圖像站再筆順，返回回圖像站', async ({ page }) => {
  await page.goto('./#/lesson/bpmf-01/char/' + encodeURIComponent('ㄅ') + '/image');
  const card = page.getByTestId('image-memory');
  await expect(card).toBeVisible();
  await expect(card.locator('img').first()).toHaveAttribute('data-art-id', 'bpmf-memory/01');
  await expect(card.locator('img').first()).toHaveAttribute('src', /^data:image\/webp;base64,/);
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
  await expect(card.locator('img').first()).toHaveAttribute('src', /^data:image\/webp;base64,/);
  await expect(card).toContainText('耳朵聽聽，ㄦㄦㄦ');
});

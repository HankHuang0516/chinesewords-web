import { expect, type Page } from '@playwright/test';

export async function imageToStroke(page: Page, action: 'click' | 'tap' = 'click') {
  await expect(page.getByTestId('image-memory')).toBeVisible();
  await page.getByTestId('btn-next')[action]();
  await expect(page.getByTestId('writer-box')).toBeVisible();
}

export async function strokeToMap(page: Page, action: 'click' | 'tap' = 'click') {
  const back = page.getByTestId('btn-flow-back');
  await back[action]();
  await expect(page.getByTestId('image-memory')).toBeVisible();
  await back[action]();
  await expect(page.getByTestId('station').first()).toBeVisible();
}

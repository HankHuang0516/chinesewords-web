import { expect, test } from '@playwright/test';

test('360px、iPad 的小朋友文字至少 16px，筆畫數不折成兩行', async ({page}, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width:360,height:740 });
  const font = async (selector: string) => {
    const el = page.locator(selector).first();
    await expect(el).toBeVisible();
    expect(await el.evaluate(node => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(16);
  };
  await page.goto('./#/');
  await font('.lesson-chars');
  await font('.grade-meta');
  await page.goto('./#/lesson/k1-01');
  await font('.station-char');
  await page.goto('./#/lesson/k1-01/char/%E6%8B%8D/stroke');
  await font('.stroke-meta');
  await font('[data-testid="btn-say"] > span');
  for (const label of ['.stroke-meta', '.stroke-buttons .big-btn > span']) {
    const contrast = await page.locator(label).first().evaluate(el => {
      const luminance = (rgb: string) => {
        const channels = (rgb.match(/\d+/g) ?? []).slice(0, 3).map(v => Number(v) / 255)
          .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
        return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
      };
      const style = getComputedStyle(el);
      const a = luminance(style.color), b = luminance(style.backgroundColor);
      return (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  }
  const count = page.locator('.stroke-count');
  await expect(count).toHaveText('8 畫');
  expect(await count.evaluate(node => getComputedStyle(node).whiteSpace)).toBe('nowrap');
  await expect(page.getByTestId('btn-next')).toBeInViewport({ ratio:1 });
});

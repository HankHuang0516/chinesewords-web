import { expect, test } from '@playwright/test';

// 右上角兩顆鈕：平板、電腦各種寬度都在畫面裡、不壓招牌、真的點得到。
test('關於頁的「資料來源」「使用說明」看得到、點得到，不壓招牌', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', '測試自己設定畫面大小，一種就夠');
  for (const width of [360, 390, 641, 768, 834, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('about:blank');
    await page.goto('./#/about');
    const sign = (await page.locator('.clay-about .map-title').boundingBox())!;
    for (const [name, target] of [['資料來源', '.about-hold-heading'], ['使用說明', '.about-box p[tabindex]']]) {
      const button = page.getByRole('button', { name, exact: true });
      const box = (await button.boundingBox())!;
      expect(box.x, `${width} ${name}`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${width} ${name} 在畫面裡`).toBeLessThanOrEqual(width);
      const apart = box.x >= sign.x + sign.width || box.x + box.width <= sign.x || box.y + box.height <= sign.y;
      expect(apart, `${width} ${name} 不壓招牌`).toBe(true);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.locator(target)).toBeFocused();
    }
  }
});

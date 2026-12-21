import { expect, test } from '@playwright/test';

const speeds = [
  { name: '語音速度', testId: 'setting-speed' },
  { name: '筆順速度', testId: 'setting-stroke-speed' },
] as const;

for (const width of [320, 360, 1024]) {
  test(`設定速度標籤與分段按鈕都可見可操作（${width}px）`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 1024 ? 768 : 568 });
    await page.goto('./#/');
    await page.getByTestId('btn-settings').tap();
    await expect(page.getByRole('heading', { name: '設定' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const measured = [];
    for (const { name } of speeds) {
      const group = page.getByRole('group', { name, exact: true });
      const row = group.locator('..');
      await row.scrollIntoViewIfNeeded();
      const geometry = await row.evaluate(el => {
        const label = el.querySelector('.setting-label')!;
        const range = document.createRange();
        const text = [...label.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())!;
        range.selectNodeContents(text);
        const t = range.getBoundingClientRect();
        return [...el.querySelectorAll('button')].map(button => {
          const b = button.getBoundingClientRect();
          return {
            overlapWidth: Math.max(0, Math.min(t.right, b.right) - Math.max(t.left, b.left)),
            overlapHeight: Math.max(0, Math.min(t.bottom, b.bottom) - Math.max(t.top, b.top)),
            width: b.width,
            height: b.height,
            left: b.left,
            right: b.right,
          };
        });
      });
      measured.push({ name, geometry });
    }
    if (process.env.SETTINGS_SPEED_CAPTURE) {
      await page.screenshot({
        path: `${process.env.SETTINGS_SPEED_CAPTURE}/speed-${width}-${info.project.name}.png`,
        fullPage: true,
      });
    }
    expect(measured.flatMap(({ name, geometry }) =>
      geometry.filter(b => b.overlapWidth > 1 && b.overlapHeight > 1)
        .map(b => ({ name, overlapWidth: b.overlapWidth, overlapHeight: b.overlapHeight })),
    )).toEqual([]);
    for (const { geometry } of measured) {
      expect(geometry).toHaveLength(3);
      for (const b of geometry) {
        expect(b.width).toBeGreaterThanOrEqual(56);
        expect(b.height).toBeGreaterThanOrEqual(56);
        expect(b.left).toBeGreaterThanOrEqual(0);
        expect(b.right).toBeLessThanOrEqual(width);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    for (const { name, testId } of speeds) {
      const group = page.getByRole('group', { name, exact: true });
      const fast = group.getByTestId(`${testId}-fast`);
      await fast.tap();
      await expect(fast).toHaveAttribute('aria-pressed', 'true');
      await expect(group.getByTestId(`${testId}-mid`)).toHaveAttribute('aria-pressed', 'false');
    }
    await page.reload();
    for (const { testId } of speeds) {
      await expect(page.getByTestId(`${testId}-fast`)).toHaveAttribute('aria-pressed', 'true');
    }
  });
}

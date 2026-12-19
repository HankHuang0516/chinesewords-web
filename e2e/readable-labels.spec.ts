import { expect, test, type Locator } from '@playwright/test';

async function readable(el: Locator) {
  await expect(el).toBeVisible();
  expect(await el.evaluate(node => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(16);
}

test('360px、iPad 的小朋友文字至少 16px，筆畫數不折成兩行', async ({ page }) => {
  const mobile = (page.viewportSize()?.width ?? 1024) < 760;
  if (mobile) await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/');
  await readable(page.locator('.lesson-chars').first());
  const grade = page.getByRole('button', { name: /一年級，\d+ 課，\d+ 字/ });
  await readable(grade.getByText('一年級', { exact: true }));
  if (!mobile) await readable(grade.locator('.grade-meta'));
  await page.goto('./#/lesson/k1-01');
  await readable(page.locator('.station-char').first());
  await page.goto('./#/lesson/k1-01/char/%E6%8B%8D/stroke');
  const meta = page.getByTestId('stroke-meta-inline');
  for (const label of ['注音：ㄆㄞ', '部首：手', '8 畫']) await readable(meta.getByText(label, { exact: true }));

  // Use the painted label and its opaque panel instead of an icon-only button's hidden span.
  const contrast = await meta.evaluate(el => {
    const luminance = (rgb: string) => {
      const channels = (rgb.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
      if (channels.length < 3 || (channels.length === 4 && channels[3] !== 1)) throw new Error('Expected an opaque label color');
      const [r, g, b] = channels.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      return r * .2126 + g * .7152 + b * .0722;
    };
    const label = el.querySelector('.stroke-count')!;
    const ink = luminance(getComputedStyle(label).color);
    const panel = luminance(getComputedStyle(el).backgroundColor);
    return (Math.max(ink, panel) + .05) / (Math.min(ink, panel) + .05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  await expect(meta.getByText('8 畫', { exact: true })).toHaveCSS('white-space', 'nowrap');

  const say = page.getByRole('button', { name: '點我聽', exact: true });
  await expect(say).toBeInViewport({ ratio: 1 });
  const area = await say.boundingBox();
  expect(area).not.toBeNull();
  expect(Math.min(area!.height, area!.width)).toBeGreaterThanOrEqual(56);
});

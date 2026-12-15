import { expect, test, type Page } from '@playwright/test';

async function solve(page: Page) {
  const slots = page.getByTestId('slot');
  for (let i = 0; i < await slots.count(); i++) {
    const slot = slots.nth(i);
    const answer = await slot.getAttribute('data-expected');
    const source = page.locator(`[data-testid="tile"][data-char="${answer}"]`).first();
    const from = (await source.boundingBox())!;
    const to = (await slot.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(slot).toHaveAttribute('data-filled', 'true');
  }
  await expect(page.getByTestId('btn-next')).toBeEnabled();
}

async function checkOneScreen(page: Page) {
  await expect(page.getByTestId('btn-next')).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('btn-prompt-replay')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.r3-word-stage .build-prompt')).toHaveCount(0);
  const results = await page.locator('.r3-word-stage :is(.slot,.tile:not(.tile-placeholder)), .r3-word-stage .r3-word-next, .r3-word-stage .r3-word-mascot').evaluateAll(elements => {
    const rects = elements.map(el => [el, el.getBoundingClientRect()] as const);
    const outside = rects.filter(([, r]) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).length;
    const small = rects.filter(([el, r]) => el.matches('.slot,.tile') && Math.min(r.width,r.height) < 72).length;
    const overlaps = rects.reduce((n, [, a], index) => n + rects.slice(index + 1).filter(([, b]) =>
      Math.min(a.right,b.right) - Math.max(a.left,b.left) > 1 &&
      Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top) > 1,
    ).length, 0);
    return { outside, small, overlaps, pageScroll: document.documentElement.scrollHeight > innerHeight + 1 };
  });
  expect(results).toEqual({ outside: 0, small: 0, overlaps: 0, pageScroll: false });
}

test('拼詞採用完整畫面，四字長題在 360 寬也能拖完且下一步可見', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(`./#/lesson/k1-05/char/${encodeURIComponent('又')}/word`);
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  await checkOneScreen(page);
  await solve(page);
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('slot')).toHaveCount(4);
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  await checkOneScreen(page);
  await solve(page);
});

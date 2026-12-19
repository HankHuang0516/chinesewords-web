import { expect, test } from '@playwright/test';

test('首頁課卡保留每課的完整封面，窄版保留課號與生字預覽', async ({ page }, info) => {
  await page.goto('./#/');
  const cards = page.getByTestId('lesson-card');
  for (const id of ['k1-00', 'k1-01', 'k1-02', 'k1-03', 'k1-04', 'k1-05']) {
    const card = cards.and(page.locator(`[data-lesson="${id}"]`));
    const image = card.locator('.lesson-emoji img');
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(image).toHaveAttribute('data-art-id', `${id}/cover`);
    await expect(image).toHaveCSS('object-fit', 'contain');
    await expect(card.locator('.lesson-title')).toBeVisible();
    if (info.project.name === 'mobile') {
      await expect(card.locator('.lesson-chars')).toBeVisible();
      await expect(card.locator('.lesson-no')).toBeVisible();
    }
  }
});

test('地圖不顯示心、星星保留、續玩標籤完整、站點不會搶走彼此的點擊', async ({ page }, info) => {
  const sizes = info.project.name === 'mobile' ? [[360, 640], [390, 700], [412, 730], [390, 844]] : [[1024, 768]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto('./#/lesson/k1-01');
    const rewards = page.locator('.r3-map-rewards');
    await expect(rewards.locator('.r3-map-hearts img')).toHaveCount(4);
    // 還沒開始玩之前地圖不顯示心（iPad 比照手機，不暗示已扣心）
    await expect(rewards.locator('.r3-map-hearts')).toBeHidden();
    await expect(rewards.getByTestId('map-star-slots')).toBeVisible();
    const result = await page.locator('.clay-lesson-map').evaluate(main => {
      const get = (selector: string) => main.querySelector(selector)!.getBoundingClientRect();
      const all = (selector: string) => Array.from(main.querySelectorAll(selector), node => node.getBoundingClientRect());
      const intersect = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > .5
        && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .5;
      const arrow = get('.clay-map-next img');
      const text = get('.clay-map-next > span:last-child');
      const button = get('.clay-map-next');
      const stations = all('.station');
      const labels = all('.station-char, .station-label');
      return {
        rewardsSeparate: !intersect(get('.r3-map-hearts'), get('.clay-map-stars')),
        labelBelowIcon: text.top >= arrow.bottom && text.bottom <= button.bottom + 1 && text.right <= button.right + 1,
        stationOverlaps: stations.flatMap((a, i) => stations.slice(i + 1).flatMap((b, j) =>
          [a, labels[i]].some(x => [b, labels[i + j + 1]].some(y => intersect(x, y))) ? [[i, i + j + 1]] : [])),
        blocksContinue: [...stations, ...labels].some(a => intersect(a, button)),
      };
    });
    expect(result, `${width}×${height}`).toEqual({ rewardsSeparate: true, labelBelowIcon: true, stationOverlaps: [], blocksContinue: false });
  }
});

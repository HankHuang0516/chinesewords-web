import { expect, test } from '@playwright/test';

test('首頁課卡封面填滿圖框、幾乎不裁到畫面，窄版保留課號與生字預覽', async ({ page }, info) => {
  await page.goto('./#/');
  const cards = page.getByTestId('lesson-card');
  for (const id of ['k1-00', 'k1-01', 'k1-02', 'k1-03', 'k1-04', 'k1-05']) {
    const card = cards.and(page.locator(`[data-lesson="${id}"]`));
    const image = card.locator('.lesson-emoji img');
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(image).toHaveAttribute('data-art-id', `${id}/cover`);
    // 看板 #963：三年級起的封面是正方形，contain 會在左右留大塊白，改成填滿。
    // 一上這幾課的橫幅封面仍要看得到九成以上。
    await expect(image).toHaveCSS('object-fit', 'cover');
    const visible = await image.evaluate((el: HTMLImageElement) => {
      const box = el.clientWidth / el.clientHeight;
      const art = el.naturalWidth / el.naturalHeight;
      return Math.min(box / art, art / box);
    });
    expect(visible, `${id} 封面看得到的比例`).toBeGreaterThan(0.9);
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
    const resume = page.getByRole('button', { name: '繼續這一課' });
    const label = resume.getByText('繼續學習', { exact: true });
    const icon = resume.locator('img');
    await expect(icon).toBeVisible();
    await icon.evaluate(async (element: HTMLImageElement) => element.decode());
    await page.evaluate(() => document.fonts.ready);
    const result = await page.locator('.clay-lesson-map').evaluate(main => {
      const get = (selector: string) => main.querySelector(selector)!.getBoundingClientRect();
      const all = (selector: string) => Array.from(main.querySelectorAll(selector), node => node.getBoundingClientRect());
      const intersect = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > .5
        && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .5;
      const arrow = get('.clay-map-next img');
      const label = main.querySelector('.clay-map-next > span:last-child')!;
      const range = document.createRange();
      range.selectNodeContents(label);
      const runs = Array.from(range.getClientRects());
      const button = get('.clay-map-next');
      const labelBox = label.getBoundingClientRect();
      const stations = all('.station');
      // The label box includes decorative padding, which can extend past
      // the marker without any text or target covering its neighbor.
      const labels = Array.from(main.querySelectorAll('.station-char, .station-label'), element => {
        const ink = document.createRange();
        ink.selectNodeContents(element);
        return ink.getBoundingClientRect();
      });
      return {
        rewardsSeparate: !intersect(get('.r3-map-hearts'), get('.clay-map-stars')),
        // The decorative pill can be wider than the arrow. Test its text,
        // not the pill's padding, against the actual controls and viewport.
        // 手機是一顆橫的膠囊鈕，字在圖右邊；平板、電腦字在圖下面。兩種都不能疊到圖。
        labelClearOfIcon: runs.length > 0 && runs.every(text =>
          (text.top >= arrow.bottom || text.left >= arrow.right) && text.bottom <= button.bottom + 1
          && text.left >= Math.max(0, labelBox.left) - 1
          && text.right <= Math.min(innerWidth, labelBox.right) + 1),
        iconBigEnough: Math.min(arrow.width, arrow.height) >= 44,
        stationOverlaps: stations.flatMap((a, i) => stations.slice(i + 1).flatMap((b, j) =>
          [a, labels[i]].some(x => [b, labels[i + j + 1]].some(y => intersect(x, y))) ? [[i, i + j + 1]] : [])),
        blocksContinue: [...stations, ...labels].some(a => intersect(a, button)),
      };
    });
    expect(result, `${width}×${height}`).toEqual({ rewardsSeparate: true, labelClearOfIcon: true, iconBigEnough: true, stationOverlaps: [], blocksContinue: false });
    await label.scrollIntoViewIfNeeded();
    await expect(label).toBeInViewport({ ratio: 1 });
    const covered = await label.evaluate(element => {
      const {left,top,width,height} = element.getBoundingClientRect();
      const button = element.closest('button')!;
      return [0.1, 0.5, 0.9].flatMap(x => [0.2, 0.5, 0.8].map(y =>
        button.contains(document.elementFromPoint(left + x * width, top + y * height)),
      )).includes(false);
    });
    expect(covered, '整個繼續學習標籤都應可點').toBe(false);
    await label.click();
    await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\//);
  }
});

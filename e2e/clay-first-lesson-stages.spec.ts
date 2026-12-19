import { expect, test } from '@playwright/test';

test('拍拍手每個關卡都在黏土路線上，原來的解鎖狀態不變', async ({ page }) => {
  await page.goto('./#/lesson/k1-01');
  const map = page.locator('.clay-lesson-map');
  await expect(map).toBeVisible();
  const stations = map.locator('.station');
  await expect(stations).toHaveCount(12);
  await expect(map.locator('[data-state="current"]')).toHaveCount(1);
  await expect(map.getByTestId('quiz-station').first()).toBeDisabled();
  await expect(map.getByTestId('story-station')).toBeDisabled();
  const viewport = page.viewportSize()!;
  for (const button of await stations.all()) {
    const box = await button.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(56);
    expect(box!.height).toBeGreaterThanOrEqual(56);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 0.01);
    expect(await button.evaluate((el) => {
      const {x,y,width,height} = el.getBoundingClientRect();
      const hit = document.elementFromPoint(x+width/2,y+height/2);
      // A locked station is still disabled; its wrapper owns the helpful
      // pointer response, not the button's normal navigation handler.
      return (el instanceof HTMLButtonElement && el.disabled ? el.parentElement : el)?.contains(hit) ?? false;
    })).toBe(true);
  }
  for (const img of await map.locator('img').all()) {
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await map.getByRole('button',{name:'繼續這一課'}).click();
  await expect(page.locator('.clay-stroke')).toBeVisible();
  await page.getByTestId('btn-flow-back').click();
  await expect(map).toBeVisible();
});

test('生字頁可重播、進描寫，未寫完不能跳關，手機寬度不溢出', async ({ page }) => {
  await page.goto('./#/lesson/k1-01');
  await page.locator('[data-state="current"]').click();
  const stroke = page.locator('.clay-stroke');
  await expect(stroke).toBeVisible();
  for (const name of ['btn-replay','btn-rewrite','btn-say','btn-next']) {
    const {width,height} = (await stroke.getByTestId(name).boundingBox())!;
    expect(width).toBeGreaterThanOrEqual(56);
    expect(height).toBeGreaterThanOrEqual(56);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  const writer = page.getByTestId('writer-box');
  // The automatic opening demo must finish first. Capture the replay phase
  // in-page rather than relying on a polling interval to see an animation.
  await expect(writer).toHaveAttribute('data-phase','quiz');
  await writer.evaluate((el) => {
    const observer = new MutationObserver(() => {
      if (el.getAttribute('data-phase') === 'animating') {
        el.setAttribute('data-observed-replay','yes');
        observer.disconnect();
      }
    });
    observer.observe(el,{attributes:true,attributeFilter:['data-phase']});
  });
  await stroke.getByTestId('btn-replay').click();
  await expect(writer).toHaveAttribute('data-observed-replay','yes');
  await stroke.getByTestId('btn-rewrite').click();
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','quiz');
  await expect(stroke.getByTestId('btn-next')).toBeDisabled();
  await stroke.getByTestId('btn-flow-back').click();
  await expect(page.locator('.clay-lesson-map')).toBeVisible();
});

import { expect, test, type Page } from '@playwright/test';

async function fits(page: Page, next: boolean) {
  await expect(page.getByTestId('tile').first()).toBeVisible();
  const b = await page.evaluate((checkNext) => {
    const selector = 'main .topbar, main .build-prompt, main .practice-lesson-art, main .quiz-pic, main .tile:not(.tile-placeholder), main .slots, main .slot' + (checkNext ? ', main [data-testid="btn-next"]' : '');
    const failures = [];
    for (const el of document.querySelectorAll(selector)) {
      const rect = el.getBoundingClientRect();
      if (rect.top < -1 || rect.bottom > innerHeight + 1 || rect.left < -1 || rect.right > innerWidth + 1) failures.push({ item: el.className, rect: rect.toJSON() });
      if (el.matches('.tile, .slot') && Math.min(rect.width, rect.height) < 56) failures.push({ item: 'short target', rect: rect.toJSON() });
    }
    if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight + 1) failures.push({ item: 'page scroll' });
    return failures;
  }, next);
  expect(b).toEqual([]);
}

for (const viewport of [{ width:360, height:640 }, { width:360,height:740 }, {width:412,height:915}]) {
  test(`${viewport.width}×${viewport.height} 小測驗、拼詞、拼句不用捲就能操作`, async ({page}, info) => {
    test.skip(info.project.name !== 'mobile', '手機捕捉');
    await page.setViewportSize(viewport);
    await page.goto('./#/lesson/k1-01/quiz/1');
    await expect(page.getByTestId('btn-next')).toBeDisabled();
    await fits(page, true);
    const slot = page.getByTestId('slot');
    const answer = await slot.getAttribute('data-expected');
    const tile = page.locator(`[data-testid="tile"][data-char="${answer}"]`);
    const from = (await tile.boundingBox())!, to = (await slot.boundingBox())!;
    await page.mouse.move(from.x + from.width/2, from.y + from.height/2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width/2, to.y + to.height/2, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByTestId('btn-next')).toBeEnabled();
    if (process.env.CLAY_COMPACT_SHOTS) {
      await page.screenshot({path:`${process.env.CLAY_COMPACT_SHOTS}/${viewport.width}x${viewport.height}.png`});
    }
    await page.goto('./#/lesson/k1-01/char/%E4%B9%9F/word');
    await fits(page, true);
    await page.goto('./#/lesson/k1-06/char/%E7%B4%85/sentence');
    await page.getByTestId('btn-scatter').click();
    await fits(page, true);
  });
}

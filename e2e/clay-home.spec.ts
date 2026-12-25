import { expect, test } from '@playwright/test';

test('黏土首頁的首學期課卡可讀，保留進課與回首頁', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen','1'));
  await page.goto('./#/');
  const home = page.locator('.home');
  const cards = home.locator('.term-section').first().getByTestId('lesson-card');
  await expect(cards).toHaveCount(7);
  for (const card of await cards.all()) {
    const image = card.locator('img[data-art-id$="/cover"]');
    await expect.poll(() => image.evaluate((img) => img instanceof HTMLImageElement && img.naturalWidth > 0)).toBe(true);
  }
  const viewport = page.viewportSize()!;
  for (const control of await home.locator('.grade-card,.topbar-actions button').all()) {
    const box = await control.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(56);
    expect(box!.height).toBeGreaterThanOrEqual(56);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
  }
  const firstLesson = home.locator('[data-lesson="k1-01"]');
  await expect(firstLesson).toContainText('拍拍手');
  await expect(firstLesson).toContainText('拍 手 左 右');
  await expect(firstLesson.locator('.lesson-title')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
  await firstLesson.click();
  await expect(page.getByTestId('station').first()).toBeVisible();
  await page.getByRole('button',{name:'回首頁'}).click();
  await expect(firstLesson).toBeVisible();
});

test('新名稱單行顯示在首頁標題牌，也用於頁籤、描述、關於和家長頁', async ({ page }, info) => {
  const name = '國小認字寫字';
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
  await page.goto('./#/');
  const plaque = page.locator('.home .app-title');
  await expect(plaque).toHaveText(name);
  await expect(page).toHaveTitle(name);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^國小認字寫字：/);
  await page.evaluate(() => document.fonts.ready);
  const metrics = await plaque.evaluate((element) => {
    const span = element.querySelector('span')!;
    const plaque = element.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(span);
    const lines = Array.from(range.getClientRects());
    const ink = range.getBoundingClientRect();
    // The plaque has an illustrated rim inside its image box, not a CSS border.
    const dx = plaque.width * .12;
    const dy = plaque.height * .12;
    return {
      lines: lines.length,
      left: ink.left - plaque.left - dx,
      right: plaque.right - ink.right - dx,
      top: ink.top - plaque.top - dy,
      bottom: plaque.bottom - ink.bottom - dy,
      width: document.documentElement.scrollWidth,
    };
  });
  expect(metrics.lines).toBe(1);
  for (const gap of [metrics.left, metrics.right, metrics.top, metrics.bottom]) {
    expect(gap).toBeGreaterThanOrEqual(6);
  }
  expect(metrics.width).toBe(page.viewportSize()!.width);
  const capture = process.env.RENAME_HOME_CAPTURE;
  if (capture && info.project.name !== 'webkit-ipad') {
    await page.screenshot({ path: `${capture}/home-${info.project.name}.png`, animations: 'disabled' });
    console.log(`首頁標題 ${info.project.name}：${JSON.stringify(metrics)}`);
  }
  await page.getByTestId('btn-about').click();
  await expect(page.locator('.about-list')).toContainText(name);
  await page.goto('./#/parent');
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
});

// 12/25：手機上對話擠在三個角色右邊，「你來了，我們慢慢開始。」斷成四行 → 放到角色下面、整排寬
for (const width of [360, 390]) {
  test(`首頁角色的對話 ${width}：在角色下面，每位角色說的話最多兩行，角色都還點得到`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
    await page.goto('./#/');
    const stage = page.getByTestId('home-companions');
    await stage.scrollIntoViewIfNeeded();
    const figures = stage.getByTestId('companion-btn');
    await expect(figures).toHaveCount(3);
    for (const figure of await figures.all()) {
      await figure.click();
      const [bubble, person, outer] = [await stage.getByTestId('companion-bubble').boundingBox(), await figure.boundingBox(), await stage.boundingBox()];
      expect(bubble!.y).toBeGreaterThanOrEqual(person!.y + person!.height);
      expect(bubble!.width).toBeGreaterThan(outer!.width * 0.85);
      expect(person!.width).toBeGreaterThanOrEqual(56);
      const lines = await stage.locator('.companion-bubble-text').evaluate((el) => {
        const range = document.createRange(); range.selectNodeContents(el);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      });
      expect(lines).toBeLessThanOrEqual(2);
    }
  });
}

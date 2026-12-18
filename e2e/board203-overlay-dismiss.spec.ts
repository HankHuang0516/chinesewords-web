import { expect, test, type Page } from '@playwright/test';

// 看板 #203：對話/提示點外消失且不誤觸底下，消失後底下可操作。
// 全畫面互擋量測在 scripts/audit-overlap.mjs（CI 全數）；這裡鎖互動行為。

async function seed(page: Page, voiceNoteSeen = true) {
  await page.addInitScript((seen) => {
    localStorage.setItem('chinesewords-progress', JSON.stringify({
      version: 1, chars: {}, dictation: {}, quizStars: {}, quizMistakes: [],
      storyRead: {}, totalSeconds: 0, guidesSeen: {},
    }));
    localStorage.setItem('chinesewords-settings', JSON.stringify({
      version: 1, zhuyin: true, voice: true, speed: 'mid', volume: 'loud',
      hand: 'right', strokeSpeed: 'mid',
    }));
    if (seen) localStorage.setItem('chinesewords-voice-note-seen', '1');
    else localStorage.removeItem('chinesewords-voice-note-seen');
  }, voiceNoteSeen);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
});

test('家長門 dialog 點 backdrop 關閉，底下可操作', async ({ page }) => {
  await seed(page);
  await page.goto('./#/');
  await page.getByTestId('btn-parent').click();
  await expect(page.getByTestId('parent-hold-panel')).toBeVisible();
  await page.mouse.click(6, 6);
  await expect(page.getByTestId('parent-hold-panel')).toHaveCount(0);
  await page.getByTestId('btn-settings').click();
  await expect(page).toHaveURL(/#\/settings/);
});

test('QA 跳關選單點外關閉不誤觸，底下可操作', async ({ page }) => {
  await seed(page);
  await page.goto('./?qa=1#/');
  await page.getByTestId('qa-jump-btn').click();
  await expect(page.getByTestId('qa-jump-menu')).toBeVisible();
  await page.mouse.click(352, 90);
  await expect(page.getByTestId('qa-jump-menu')).toHaveCount(0);
  await expect(page).not.toHaveURL(/#\/settings/);
  await page.getByTestId('btn-settings').click();
  await expect(page).toHaveURL(/#\/settings/);
});

test('About toast 不擋確認鈕', async ({ page }) => {
  await seed(page);
  await page.goto('./#/about');
  const link = page.getByTestId('about-link').first();
  await link.scrollIntoViewIfNeeded();
  await link.click();
  await expect(page.locator('.toast')).toBeVisible();
  await expect(page.locator('.toast')).toHaveCSS('pointer-events', 'none');
  await page.locator('.r1-about-confirm').click();
  await expect(page).not.toHaveURL(/#\/about/);
});

test('鎖定測驗面板點外回地圖', async ({ page }) => {
  await seed(page);
  await page.goto('./#/lesson/k1-01/quiz/0');
  await expect(page.getByTestId('locked-quiz-panel')).toBeVisible();
  await page.mouse.click(180, 60);
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
});

test('語音提示點外消失不誤觸課卡，之後課卡可點', async ({ page }) => {
  await seed(page, false);
  await page.goto('./#/');
  const note = page.getByTestId('voice-first-note');
  await expect(note).toBeVisible({ timeout: 10_000 });
  const card = page.getByTestId('lesson-card').first();
  await card.scrollIntoViewIfNeeded();
  const box = (await card.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(note).toHaveCount(0);
  await expect(page).not.toHaveURL(/#\/lesson\//);
  await card.click();
  await expect(page).toHaveURL(/#\/lesson\//);
});

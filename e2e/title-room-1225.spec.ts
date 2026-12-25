import { expect, test } from '@playwright/test';

// 標題要看得到：手機拼句的圖和提示不蓋「拼句」標題；平板、電腦的地圖課名在木牌裡、不碰星星；「關於」沒有框壓在字上。
const SENTENCES = [
  { count: 6, lesson: 'hanlin-g1-a-l01', char: '起' },
  { count: 7, lesson: 'hanlin-g1-b-l05', char: '但' },
  { count: 8, lesson: 'hanlin-g2-a-l01', char: '雲' },
  { count: 10, lesson: 'hanlin-g2-a-l01', char: '電' },
  { count: 16, lesson: 'hanlin-g6-a-l01', char: '蛹' },
];

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', '測試自己設定畫面大小，一種就夠');
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
  });
});

for (const { count, lesson, char } of SENTENCES) {
  test(`手機拼句 ${count} 個字：圖和提示不蓋標題，提示不蓋格子`, async ({ page }) => {
    for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      await page.goto('about:blank');
      await page.goto(`./#/lesson/${lesson}/char/${encodeURIComponent(char)}/sentence`);
      await page.getByTestId('btn-scatter').click();
      await expect(page.locator('.tile-board')).toHaveAttribute('data-count', String(count));
      const room = await page.locator('.flow-sentence').evaluate(async (screen) => {
        const image = screen.querySelector<HTMLImageElement>('img.practice-lesson-art')!;
        await image.decode();
        const range = document.createRange();
        range.selectNodeContents(screen.querySelector('.map-title')!);
        const title = range.getBoundingClientRect();
        const hint = screen.querySelector('.build-prompt')!.getBoundingClientRect();
        const slots = [...screen.querySelectorAll('.slot')].map((slot) => slot.getBoundingClientRect().top);
        return { art: image.getBoundingClientRect().top - title.bottom, hint: hint.top - title.bottom, slot: Math.min(...slots) - hint.bottom };
      });
      expect(room.art, `${viewport.width} 圖和標題`).toBeGreaterThan(0);
      expect(room.hint, `${viewport.width} 提示和標題`).toBeGreaterThan(0);
      expect(room.slot, `${viewport.width} 提示和格子`).toBeGreaterThanOrEqual(0);
    }
  });
}

test('平板、電腦的課程地圖：課名在木牌裡，牌子不碰返回鈕和星星', async ({ page }) => {
  for (const viewport of [{ width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1280, height: 800 }]) {
    for (const lesson of ['k1-01', 'k1-04', 'hanlin-g5-b-l02', 'nani-g6-b-l09']) {
      await page.setViewportSize(viewport);
      await page.goto('about:blank');
      await page.goto(`./#/lesson/${lesson}`);
      await expect(page.locator('.station').first()).toBeVisible();
      const room = await page.locator('.clay-lesson-map').evaluate((map) => {
        const title = map.querySelector('.map-title')!;
        const range = document.createRange();
        range.selectNodeContents(title);
        const text = range.getBoundingClientRect(), plate = title.getBoundingClientRect();
        return {
          left: text.left - plate.left, right: plate.right - text.right,
          back: plate.left - map.querySelector('.topbar > .round-btn')!.getBoundingClientRect().right,
          stars: map.querySelector('.clay-map-stars')!.getBoundingClientRect().left - plate.right,
        };
      });
      const at = `${viewport.width} ${lesson}`;
      expect(Math.min(room.left, room.right), `${at} 課名離牌子邊`).toBeGreaterThan(20);
      expect(Math.min(room.back, room.stars), `${at} 牌子離返回鈕、星星`).toBeGreaterThan(0);
    }
  }
});

test('平板、電腦的「關於」：說明文字上面沒有多的框', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./#/about');
  await expect(page.locator('.about-box')).toBeVisible();
  expect(await page.locator('.clay-about .topbar').evaluate((bar) => getComputedStyle(bar, '::after').content)).toBe('none');
});

import { expect, test } from '@playwright/test';

const lesson = '#/lesson/bpmf-01';
const step = (char: string, name: string) => `${lesson}/char/${encodeURIComponent(char)}/${name}`;
const pages = ['#/', '#/settings', '#/about', '#/parent', lesson, step('ㄅ', 'image'), step('ㄆ', 'stroke'), `${lesson}/picquiz/0`, `${lesson}/quiz/0`];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('bpmf-voice-note-seen', '1');
    const learned = { learnedAt: '2026-01-01T00:00:00Z', writeCount: 1, mistakes: 0, lastPracticedAt: '2026-01-01T00:00:00Z' };
    if (!localStorage.getItem('bpmf-progress')) localStorage.setItem('bpmf-progress', JSON.stringify({
      version: 1, chars: { 'bpmf-01': { ㄅ: learned, ㄆ: learned, ㄇ: learned } }, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0,
    }));
  });
});

for (const hash of pages) {
  test(`手機橫放蓋住 ${decodeURIComponent(hash)}，轉直後還在原本那一頁`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`./${hash}`);
    await expect(page.locator('.app-shell button').first()).toBeVisible();
    const notice = page.getByTestId('orientation-notice');
    await expect(notice).toHaveCount(0);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(notice.getByRole('heading')).toHaveText('請把手機轉直');
    await expect(notice.getByRole('button')).toBeInViewport({ ratio: 1 });
    // 連按兩次 Esc（手機的返回）瀏覽器會直接關掉對話框，要自己再打開。
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('Escape');
    await expect(notice).toBeVisible();
    expect((await notice.locator('img').boundingBox())!.height).toBeGreaterThan(60);
    const reachable = await page.locator('.app-shell button').evaluateAll((buttons) => buttons.filter((b) => {
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return top && b.contains(top);
    }).length);
    expect(reachable).toBe(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(notice).toHaveCount(0);
    expect(decodeURIComponent(new URL(page.url()).hash)).toBe(decodeURIComponent(hash));
  });
}

test('平板和電腦不出現橫放提示', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.locator('.app-shell button').first()).toBeVisible();
  for (const [width, height] of [[820, 1180], [1180, 820], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByTestId('orientation-notice')).toHaveCount(0);
  }
});

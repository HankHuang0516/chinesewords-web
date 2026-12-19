import { expect, test } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

for (const [id, closing, opening] of [
  ['hanlin-g2-a-l01', '別怕。」', '雨很快停了'],
  ['hanlin-g2-a-l02', '你會交到朋友。」', '小安希望'],
  ['hanlin-g2-a-l04', '就能證明是誰。」', '小青蛙抓抓頭'],
] as const) {
  test(`${id} 對白在上一頁收尾，下一頁從敘事開始`, async ({ page }, info) => {
    await unlockStoriesForTest(page, id);
    await page.addInitScript(() => {
      localStorage.setItem('chinesewords-voice-note-seen', '1');
      localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: true }));
      const played: string[] = [];
      Object.assign(window, { storyTracksPlayed: played });
      const originalPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        const src = this.src;
        return originalPlay.call(this).then(() => { played.push(src); });
      };
    });
    await page.goto(`./#/lesson/${id}/story`);
    const story = page.getByTestId('story-page');
    const next = page.getByTestId('btn-next-page');
    for (let i = 1; i <= 3; i++) {
      await next.click();
      await expect(story).toHaveAttribute('data-page', String(i));
      if (i < 2) continue;
      await expect.poll(() => story.locator('img').evaluateAll(images =>
        images.some(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0)
      )).toBe(true);
      await page.getByRole('button', { name: '朗讀本頁', exact: true }).scrollIntoViewIfNeeded();
      await page.getByRole('button', { name: '朗讀本頁', exact: true }).click();
      await expect.poll(() => page.evaluate(track =>
        (window as unknown as { storyTracksPlayed: string[] }).storyTracksPlayed.some(src => new URL(src).pathname.endsWith(track)),
      `/voice/${id}/${id}-story-0${i + 1}.mp3`)).toBe(true);
      await page.screenshot({ path: info.outputPath(`page-${i + 1}.png`), animations: 'disabled' });
    }
    const page4 = (await story.locator('.ruby-char').allTextContents()).join('');
    expect.soft(page4.startsWith(opening), page4).toBe(true);
    await page.getByTestId('btn-prev-page').click();
    await expect(story).toHaveAttribute('data-page', '2');
    const page3 = (await story.locator('.ruby-char').allTextContents()).join('');
    expect(page3.endsWith(closing), page3).toBe(true);
  });
}

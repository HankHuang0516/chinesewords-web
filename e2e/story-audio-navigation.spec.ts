import { expect, test, type Page } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

const lesson = 'nani-g4-b-l05';
async function playing(page: Page, storyPage: string) {
  const file = `/${lesson}-story-${storyPage}.mp3`;
  await expect.poll(() => page.evaluate((suffix) => {
    const media = (window as Window & { qaStoryAudio?: HTMLMediaElement }).qaStoryAudio;
    return !!media && new URL(media.currentSrc || media.src, location.href).pathname.endsWith(suffix)
      && !media.paused && !media.ended && media.currentTime > 0.05;
  }, file)).toBe(true);
}

test('故事書換頁播放新的一頁，回地圖停止未播完的錄音', async ({ page }, info) => {
  await unlockStoriesForTest(page, lesson);
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: true }));
    const nativePlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.muted = true;
      if (new URL(this.src, location.href).pathname.includes('/nani-g4-b-l05-story-')) {
        (window as Window & { qaStoryAudio?: HTMLMediaElement }).qaStoryAudio = this;
      }
      return nativePlay.call(this);
    };
  });
  await page.goto(`./#/lesson/${lesson}/story`);
  await expect(page.getByTestId('story-page')).toHaveAttribute('data-page', '0');
  await page.getByRole('button', { name: '朗讀本頁' }).click();
  await playing(page, '01');
  await page.getByTestId('btn-next-page').click();
  await expect(page.getByTestId('story-page')).toHaveAttribute('data-page', '1');
  // Some browsers reject automatic audio without a fresh playback gesture.
  await page.getByRole('button', { name: '朗讀本頁' }).click();
  await playing(page, '02');
  await page.screenshot({ path: info.outputPath('page-2.png') });
  await page.getByRole('button', { name: '回地圖', exact: true }).click();
  await expect.poll(() => new URL(page.url()).hash).toBe(`#/lesson/${lesson}`);
  await expect.poll(() => page.evaluate(() => {
    const media = (window as Window & { qaStoryAudio?: HTMLMediaElement }).qaStoryAudio;
    return media ? { paused: media.paused, ended: media.ended, rewound: media.currentTime < 0.05 } : null;
  })).toEqual({ paused: true, ended: false, rewound: true });
  await page.screenshot({ path: info.outputPath('map.png') });
});

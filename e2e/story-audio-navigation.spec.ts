import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { turnToStoryPage, unlockStoriesForTest } from './story-progress-fixture';

const lesson = 'nani-g4-b-l05';
// The shared pool is addressed by content hash, not teacher filenames.
// Derive the two exact URLs from the source files, independent of the app's
// map selection, so a wrong page or other recording cannot satisfy the test.
async function expectedRecordings(page: Page, baseURL: string | undefined) {
  if (!baseURL) throw new Error('Missing E2E baseURL');
  const marker = await page.request.get(new URL('cw-shared-media-enabled.txt', baseURL).href);
  const body = await marker.text();
  // Legacy preview returns 404 (static server) or the SPA HTML fallback.
  const legacy = marker.status() === 404 || (marker.ok() && /^\s*<!doctype html/i.test(body));
  let shared = false;
  if (!legacy) {
    expect(marker.ok(), 'shared-mode marker readable').toBe(true);
    const parsed = JSON.parse(body);
    expect(parsed.app ?? 'chinesewords').toBe('chinesewords');
    expect([1, 2]).toContain(parsed.version);
    expect(parsed.base).toBe(new URL(baseURL).pathname);
    shared = true;
  }
  return ['01', '02'].map(storyPage => {
    const file = `voice/${lesson}/${lesson}-story-${storyPage}.mp3`;
    if (!shared) return new URL(file, baseURL).pathname;
    const hash = createHash('sha256').update(readFileSync(`public/${file}`)).digest('hex');
    return `/AiHankApps/chinesewords/media/${hash}.mp3`;
  });
}
async function playing(page: Page, path: string) {
  await expect.poll(() => page.evaluate((expected) => {
    const media = (window as Window & { qaStoryAudio?: HTMLMediaElement }).qaStoryAudio;
    return !!media && new URL(media.currentSrc || media.src, location.href).pathname === expected
      && !media.paused && !media.ended && media.currentTime > 0.05;
  }, path), { message: 'exact story recording is playing', timeout: 8000 }).toBe(true);
  console.log('playing expected story recording', path);
}

test('故事書換頁播放新的一頁，回地圖停止未播完的錄音', async ({ page, baseURL }, info) => {
  const paths = await expectedRecordings(page, baseURL);
  expect(paths[0]).not.toBe(paths[1]);
  await unlockStoriesForTest(page, lesson);
  await page.addInitScript((expectedPaths) => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: true }));
    const nativePlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.muted = true;
      if (expectedPaths.includes(new URL(this.src, location.href).pathname)) {
        (window as Window & { qaStoryAudio?: HTMLMediaElement }).qaStoryAudio = this;
      }
      return nativePlay.call(this);
    };
  }, paths);
  await page.goto(`./#/lesson/${lesson}/story`);
  await expect(page.getByTestId('story-page')).toHaveAttribute('data-page', '0');
  await page.getByRole('button', { name: '朗讀本頁' }).click();
  await playing(page, paths[0]);
  await turnToStoryPage(page, 1);
  await expect(page.getByTestId('story-page')).toHaveAttribute('data-page', '1');
  // Some browsers reject automatic audio without a fresh playback gesture.
  await page.getByRole('button', { name: '朗讀本頁' }).click();
  await playing(page, paths[1]);
  await page.screenshot({ path: info.outputPath('page-2.png') });
  await page.getByRole('button', { name: '回地圖', exact: true }).click();
  await expect.poll(() => new URL(page.url()).hash).toBe(`#/lesson/${lesson}`);
  await expect.poll(() => page.evaluate(() => {
    const media = (window as Window & { qaStoryAudio?: HTMLMediaElement }).qaStoryAudio;
    return media ? { paused: media.paused, ended: media.ended, rewound: media.currentTime < 0.05 } : null;
  })).toEqual({ paused: true, ended: false, rewound: true });
  console.log('return map stopped and rewound exact story recording');
  await page.screenshot({ path: info.outputPath('map.png') });
});

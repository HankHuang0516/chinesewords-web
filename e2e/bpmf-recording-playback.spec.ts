import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { imageToStroke, strokeToMap } from './bpmf-image-flow';
import { expect, test, type Page } from '@playwright/test';

type MediaEvent = { kind: 'play' | 'ended'; url: string };
type MediaProbe = { events: MediaEvent[]; decoded: string[]; played: string[]; ended: string[]; errors: string[]; spoken: string[] };
type ProbeWindow = typeof window & { qaMedia: MediaProbe };
async function installProbe(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: true }));
    localStorage.setItem('bpmf-voice-note-seen', '1');
    const probe: MediaProbe = { events: [], decoded: [], played: [], ended: [], errors: [], spoken: [] };
    (window as ProbeWindow).qaMedia = probe;
    const create = URL.createObjectURL;
    URL.createObjectURL = function (blob) {
      const url = create.call(URL, blob);
      if (blob instanceof Blob && blob.type === 'audio/mpeg') probe.decoded.push(url);
      return url;
    };
    const spoken = probe.spoken;
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => [{ lang: 'zh-TW', name: 'QA Taiwan' }],
      resume() {},
      cancel() {},
      speak(u: SpeechSynthesisUtterance) {
        if (u.volume > 0) spoken.push(u.text);
        u.onend?.(new Event('end') as SpeechSynthesisEvent);
      },
    } });
    const decorate = new WeakSet<HTMLMediaElement>();
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      // Keep the test quiet; let the real browser load and decode each asset.
      this.muted = true;
      if (!decorate.has(this)) {
        decorate.add(this);
        this.addEventListener('ended', () => {
          probe.ended.push(this.currentSrc);
          probe.events.push({ kind: 'ended', url: this.currentSrc });
        });
        this.addEventListener('error', () => probe.errors.push(this.currentSrc || this.src));
      }
      probe.played.push(this.src);
      probe.events.push({ kind: 'play', url: this.src });
      return play.call(this);
    };
  });
}

const probe = (page: Page) => page.evaluate(() => (window as ProbeWindow).qaMedia);
const stroke = (lesson: string, symbol: string) =>
  './#/lesson/' + lesson + '/char/' + encodeURIComponent(symbol) + '/stroke';
const matchesAsset = (file: string) => {
  const hash = createHash('sha256').update(readFileSync('public/voice/bpmf/' + file)).digest('hex');
  const extension = file.endsWith('.mp3.b64') ? '.mp3.b64' : '.mp3';
  return (url: URL) => url.pathname.endsWith('/voice/bpmf/' + file) || url.pathname.endsWith('/media/' + hash + extension);
};

for (const { lesson, symbol, symbolFile, file, wrapped } of [
  { lesson: 'bpmf-01', symbol: 'ㄅ', symbolFile: 'sym-b.mp3', file: 'bpmf-0001.mp3.b64', wrapped: true },
  { lesson: 'bpmf-03', symbol: 'ㄠ', symbolFile: 'sym-ao.mp3', file: 'bpmf-0009.mp3', wrapped: false },
]) {
  test('BPMF 點我聽：符號錄音播完才接例詞 ' + file, async ({ page }) => {
    await installProbe(page);
    await page.goto(stroke(lesson, symbol));
    const response = page.waitForResponse(r => matchesAsset(file)(new URL(r.url())));
    await page.getByTestId('btn-say').click();
    expect((await response).ok()).toBeTruthy();
    const isMOE = (url: string) => new URL(url).pathname.endsWith('/audio/bpmf/' + symbolFile);
    const isWord = (url: string) => wrapped ? url.startsWith('blob:') : matchesAsset(file)(new URL(url));
    await expect.poll(async () => (await probe(page)).ended.some(isMOE),
      { message: 'The Ministry recording finishes', timeout: 8_000 }).toBe(true);
    await expect.poll(async () => (await probe(page)).ended.some(isWord),
      { message: 'The indexed example recording finishes', timeout: 8_000 }).toBe(true);
    const { events, errors, spoken } = await probe(page);
    console.log('recorded sequence', JSON.stringify(events.filter(e => isMOE(e.url) || isWord(e.url)).map(e => ({ kind: e.kind, url: isMOE(e.url) ? 'symbol' : 'word' }))));
    const relevant = events.flatMap(({ kind, url }) =>
      isMOE(url) ? [kind + ':symbol'] : isWord(url) ? [kind + ':word'] : []);
    // Opening the stroke screen may already request the symbol; the click
    // can restart it. The word must start exactly once, after the symbol ends.
    expect(relevant.filter(event => event !== 'play:symbol')).toEqual(
      ['ended:symbol', 'play:word', 'ended:word'],
    );
    expect(errors).toEqual([]);
    expect(spoken).toEqual([]);
  });
}

test('BPMF 回地圖：延遲的例詞錄音不能在離開筆順後開始播放', async ({ page }) => {
  await installProbe(page);
  const file = 'bpmf-0001.mp3.b64';
  let markRequested = () => {};
  let release = () => {};
  const waiting = new Promise<void>(resolve => { markRequested = resolve; });
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route(matchesAsset(file), async route => {
    markRequested();
    await held;
    await route.continue();
  });
  try {
    await page.goto(stroke('bpmf-01', 'ㄅ'));
    await page.getByTestId('btn-say').click();
    await waiting;
    await strokeToMap(page);
    await expect(page).toHaveURL(/#\/lesson\/bpmf-01$/);
    const response = page.waitForResponse(r => matchesAsset(file)(new URL(r.url())));
    release();
    expect((await response).ok()).toBeTruthy();
    await expect.poll(async () => (await probe(page)).decoded.length).toBe(1);
    // Allow the complete preceding symbol and word to have played if a stale
    // callback survived. One animation frame cannot prove no late playback.
    await page.waitForTimeout(4500);
    const [decoded] = (await probe(page)).decoded;
    console.log('after leaving', JSON.stringify({ played: (await probe(page)).played.filter(url => url === decoded).length, ended: (await probe(page)).ended.filter(url => url === decoded).length }));
    expect((await probe(page)).played).not.toContain(decoded);
    expect((await probe(page)).ended).not.toContain(decoded);
    // The bytes were valid: reopening and replaying uses the very same decoded recording.
    await page.getByTestId('station').first().click();
    await imageToStroke(page);
    await page.getByTestId('btn-say').click();
    await expect.poll(async () => (await probe(page)).ended.filter(url => url.startsWith('blob:')).length,
      { timeout: 8_000 }).toBe(1);
    const { played, errors, spoken } = await probe(page);
    expect(played.filter(url => url.startsWith('blob:'))).toHaveLength(1);
    expect(errors).toEqual([]);
    expect(spoken).toEqual([]);
  } finally {
    release();
  }
});

test('BPMF 首次觸碰非播放控制不截斷已開始的口訣錄音', async ({ page }) => {
  await installProbe(page);
  const file = 'bpmf-0126.mp3';
  const isTeacher = matchesAsset(file);
  await page.goto('./#/lesson/bpmf-01/char/' + encodeURIComponent('ㄅ') + '/image');
  await expect(page.getByTestId('btn-memory-say')).toBeVisible();
  await expect.poll(async () => (await probe(page)).played.some(url => isTeacher(new URL(url))),
    { message: 'The automatic teacher recording has started', timeout: 10_000 }).toBe(true);
  // The first trusted pointer gesture is not a request to replay or stop.
  await page.locator('h1.map-title').click();
  await expect.poll(async () => (await probe(page)).ended.some(url => isTeacher(new URL(url))),
    { message: 'The same teacher recording must finish after the first gesture', timeout: 10_000 }).toBe(true);
  const { played, ended, errors, spoken } = await probe(page);
  expect(played.filter(url => isTeacher(new URL(url)))).toHaveLength(1);
  expect(ended.filter(url => isTeacher(new URL(url)))).toHaveLength(1);
  expect(played.some(url => url.startsWith('data:audio/'))).toBe(false);
  expect(errors).toEqual([]);
  expect(spoken).toEqual([]);
});

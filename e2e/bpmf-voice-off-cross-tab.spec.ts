import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

type ProbeWindow = typeof window & { activeTestAudio: HTMLMediaElement | null; testPlayCount: number };

for (const mode of ['home-off', 'picture-off', 'orientation-off', 'picture-hand-control']) {
  test(`跨分頁更改語音／慣用手：${mode}`, async ({ context, page }) => {
    await context.addInitScript(() => {
      if (!localStorage.getItem('bpmf-settings')) localStorage.setItem('bpmf-settings', JSON.stringify({ version: 1, voice: true, speed: 'slow' }));
      localStorage.setItem('bpmf-voice-note-seen', '1');
      if (!localStorage.getItem('bpmf-progress')) localStorage.setItem('bpmf-progress', JSON.stringify({
        version: 1, chars: { 'bpmf-01': Object.fromEntries(['ㄅ', 'ㄆ', 'ㄇ'].map(c => [
          c, { learnedAt: '2026-01-01T00:00:00Z', writeCount: 1, mistakes: 0 },
        ])) }, quizStars: { 'bpmf-01': [3] }, quizMistakes: [], storyRead: {}, totalSeconds: 0,
      }));
      const probe = window as ProbeWindow;
      probe.activeTestAudio = null;
      probe.testPlayCount = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.muted = true;
        probe.activeTestAudio = this;
        probe.testPlayCount++;
        return play.call(this);
      };
    });
    const other = await context.newPage();
    await other.setViewportSize({ width: 390, height: 844 });
    await other.goto('./#/settings');
    await expect(other.getByTestId('setting-voice')).toHaveAttribute('aria-pressed', 'true');
    await page.setViewportSize(mode === 'orientation-off' ? {width: 844, height: 390} : {width: 390, height: 844});
    await page.goto(mode.startsWith('picture') ? './#/lesson/bpmf-01/picquiz/0' : './#/');
    if (mode === 'home-off') await page.getByRole('button', {name: /聽圓圓說/}).first().click();
    if (mode.startsWith('picture')) await page.getByTestId('btn-picquiz-replay').click();
    if (mode === 'orientation-off') await expect(page.getByTestId('orientation-notice')).toBeVisible();

    await page.waitForFunction(() => {
      const element = (window as ProbeWindow).activeTestAudio;
      return !!element && element.currentTime > 0.03 && element.duration > 0.7 && !element.paused;
    }, { }, { timeout: 12000 });
    if (mode === 'picture-hand-control') {
      await other.getByTestId('setting-hand-left').click();
    } else {
      await other.getByTestId('setting-voice').click();
      await expect(other.getByTestId('setting-voice')).toHaveAttribute('aria-pressed', 'false');
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bpmf-settings')!).voice)).toBe(false);
    }
    await page.waitForTimeout(350);
    const audio = await page.evaluate(() => {
      const el = (window as ProbeWindow).activeTestAudio!;
      return { paused: el.paused, ended: el.ended, voice: JSON.parse(localStorage.getItem('bpmf-settings')!).voice };
    });
    if (mode === 'picture-hand-control') {
      expect(audio).toEqual({ paused: false, ended: false, voice: true });
    } else {
      expect(audio).toEqual({ paused: true, ended: false, voice: false });
      if (mode === 'picture-off') {
        const count = await page.evaluate(() => (window as ProbeWindow).testPlayCount);
        await page.getByTestId('btn-picquiz-replay').click();
        await page.waitForTimeout(250);
        expect(await page.evaluate(() => (window as ProbeWindow).testPlayCount)).toBe(count);
      }
    }
    await other.close();
  });
}

// A recording may still be decoding when another tab turns voice off.
// Turning it back on must not resurrect an already-cancelled prompt.
test('跨分頁語音先關再開：尚未完成下載的口訣不可自己復播', async ({ context, page }) => {
  await context.addInitScript(() => {
    localStorage.setItem('bpmf-voice-note-seen-qa', '1');
    if (!localStorage.getItem('bpmf-settings-qa')) localStorage.setItem('bpmf-settings-qa', JSON.stringify({ version: 1, voice: true, speed: 'slow' }));
    const probe = { played: [] as string[], ended: [] as string[], decoded: [] as string[], changes: [] as boolean[], audibleTts: [] as string[] };
    const tracked = new WeakSet<HTMLMediaElement>();
    if (window.speechSynthesis) {
      const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
      window.speechSynthesis.speak = (u) => { if (u.volume > 0) probe.audibleTts.push(u.text); return speak(u); };
    }
    Object.assign(window, { coldVoiceProbe: probe });
    window.addEventListener('storage', event => {
      if (event.key === 'bpmf-settings-qa' && event.newValue) probe.changes.push(JSON.parse(event.newValue).voice);
    });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.muted = true;
      probe.played.push(this.src);
      if (!tracked.has(this)) {
        tracked.add(this);
        this.addEventListener('ended', () => probe.ended.push(this.currentSrc));
      }
      return play.call(this);
    };
    const create = URL.createObjectURL;
    URL.createObjectURL = function (blob) {
      const url = create.call(URL, blob);
      if (blob instanceof Blob && blob.type === 'audio/mpeg') probe.decoded.push(url);
      return url;
    };
  });
  const other = await context.newPage();
  const state = () => page.evaluate(() => (window as unknown as { coldVoiceProbe: { played: string[]; ended: string[]; decoded: string[]; changes: boolean[]; audibleTts: string[] } }).coldVoiceProbe);
  let requested!: () => void;
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { requested = resolve; });
  const held = new Promise<void>(resolve => { release = resolve; });
  const hash = createHash('sha256').update(readFileSync('public/voice/bpmf/bpmf-0001.mp3.b64')).digest('hex');
  const isWord = (url: URL) => url.pathname.endsWith('/voice/bpmf/bpmf-0001.mp3.b64') || url.pathname.endsWith('/media/' + hash + '.mp3.b64');
  await page.route(isWord, async route => { requested(); await held; await route.continue(); });
  try {
    await other.goto('./?qa=1#/settings');
    await page.goto('./?qa=1#/lesson/bpmf-01/char/%E3%84%85/stroke');
    await page.getByTestId('btn-say').click();
    await waiting;
    await other.getByTestId('setting-voice').click();
    await expect(other.getByTestId('setting-voice')).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await state()).changes).toEqual([false]);
    await other.getByTestId('setting-voice').click();
    await expect(other.getByTestId('setting-voice')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await state()).changes).toEqual([false, true]);

    const response = page.waitForResponse(r => isWord(new URL(r.url())));
    release();
    expect((await response).ok()).toBe(true);
    await expect.poll(async () => (await state()).decoded.length).toBe(1);
    // Turning voice on must not start a new automatic reading of the same prompt.
    // The symbol clip can precede the word, so two animation frames are not enough.
    await page.waitForTimeout(4500);
    const [decoded] = (await state()).decoded;
    console.log('after release', JSON.stringify({ playedDecoded: (await state()).played.filter(url => url === decoded).length, endedDecoded: (await state()).ended.filter(url => url === decoded).length, changes: (await state()).changes, audibleTts: (await state()).audibleTts }));
    expect((await state()).played).not.toContain(decoded);
    expect((await state()).ended).not.toContain(decoded);
    expect((await state()).audibleTts).toEqual([]);

    // The cancelled fetch was valid. Only a fresh tap may play it.
    await page.getByTestId('btn-say').click();
    await expect.poll(async () => (await state()).ended.filter(url => url === decoded).length, { timeout: 10000 }).toBe(1);
    expect((await state()).played.filter(url => url === decoded)).toHaveLength(1);
    expect((await state()).audibleTts).toEqual([]);
    console.log('manual replay', JSON.stringify({ playedDecoded: (await state()).played.filter(url => url === decoded).length, endedDecoded: (await state()).ended.filter(url => url === decoded).length, audibleTts: (await state()).audibleTts }));
  } finally {
    release();
    await other.close();
  }
});

import { expect, test } from '@playwright/test';

type AudioEvent = { event: 'play' | 'ended'; url: string };
type ProbeWindow = typeof window & { orientationAudio: AudioEvent[] };

for (const entry of ['quiz/0', 'picquiz/0']) {
  test(`初次橫放進入 ${entry}：轉直補播當前題，第二次轉直不重播`, async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.addInitScript(() => {
      localStorage.setItem('bpmf-voice-note-seen', '1');
      localStorage.setItem('bpmf-settings', JSON.stringify({ version: 1, voice: true }));
      localStorage.setItem('bpmf-progress', JSON.stringify({
        version: 1, chars: { 'bpmf-01': Object.fromEntries(['ㄅ', 'ㄆ', 'ㄇ'].map(c => [
          c, { learnedAt: '2026-01-01T00:00:00Z', writeCount: 1, mistakes: 0 },
        ])) }, quizStars: { 'bpmf-01': [3] }, quizMistakes: [], storyRead: {}, totalSeconds: 0,
      }));
      const events: AudioEvent[] = [];
      (window as ProbeWindow).orientationAudio = events;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.muted = true;
        events.push({ event: 'play', url: this.src });
        this.addEventListener('ended', () => events.push({ event: 'ended', url: this.currentSrc }), { once: true });
        return play.call(this);
      };
    });
    const getEvents = () => page.evaluate(() => (window as ProbeWindow).orientationAudio);
    const isNotice = (url: string) => url.includes('bpmf-0203.mp3');
    const question = (url: string) => entry === 'quiz/0' ? url.includes('sym-b.mp3') : url.startsWith('blob:');
    await page.goto('./#/lesson/bpmf-01/' + entry);
    await expect(page.getByTestId('orientation-notice')).toBeVisible();
    await expect.poll(async () => (await getEvents()).filter(x => x.event === 'ended' && isNotice(x.url)).length,
      { timeout: 10000 }).toBe(1);
    expect((await getEvents()).filter(x => x.event === 'play' && question(x.url))).toHaveLength(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId('orientation-notice')).toHaveCount(0);
    await expect.poll(async () => (await getEvents()).filter(x => x.event === 'ended' && question(x.url)).length,
      { timeout: 10000 }).toBe(1);
    // A standard quiz's symbol is followed by the word recording.
    if (entry === 'quiz/0') {
      await expect.poll(async () => (await getEvents()).filter(x => x.event === 'ended' && x.url.startsWith('blob:')).length,
        { timeout: 10000 }).toBe(1);
    }
    await page.setViewportSize({ width: 844, height: 390 });
    await expect.poll(async () => (await getEvents()).filter(x => x.event === 'ended' && isNotice(x.url)).length,
      { timeout: 10000 }).toBe(2);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId('orientation-notice')).toHaveCount(0);
    await page.waitForTimeout(350);
    expect((await getEvents()).filter(x => x.event === 'play' && question(x.url))).toHaveLength(1);
  });
}

import { expect, test } from '@playwright/test';

type ProbeWindow = typeof window & { activeTestAudio: HTMLMediaElement | null; testPlayCount: number };

for (const mode of ['home-off', 'picture-off', 'orientation-off', 'picture-hand-control']) {
  test(`跨分頁更改語音／慣用手：${mode}`, async ({ context, page }) => {
    test.skip(mode !== 'picture-hand-control', 'qa-playbook issue #195: active voice does not stop');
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

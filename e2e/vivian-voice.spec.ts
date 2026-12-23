import { expect, test } from '@playwright/test';

const lesson = './#/lesson/k1-01/char/%E6%8B%8D/stroke';
const recording = /\/voice\/k1-01\/k1-l01-char-01\.mp3(?:\?|$)/;

test('首頁不載課程音檔，進生字頁播放 Vivian，試聽速度可調', async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes('k1-l01-char-01.mp3')) {
        document.documentElement.dataset.voiceRate = String(this.playbackRate);
      }
      return play.call(this);
    };
  });
  const paths: string[] = [];
  page.on('request', req => { if (req.url().includes('/voice/')) paths.push(new URL(req.url()).pathname); });
  await page.goto('./');
  await expect.poll(() => paths.some(path => path.includes('/voice/common/') && path.endsWith('.mp3'))).toBe(true);
  expect(paths.every(path => path.includes('/voice/common/'))).toBe(true);
  const requested = page.waitForRequest(req => recording.test(req.url()));
  await page.goto(lesson);
  await page.getByTestId('btn-say').click();
  await requested;
  await expect(page.locator('html')).toHaveAttribute('data-voice-rate', '1');
  expect(paths.filter(path => path.endsWith('/index.json')).every(path =>
    path.includes('/voice/common/') || path.includes('/voice/k1-01/'))).toBe(true);

  await page.goto('./#/settings');
  await page.reload();
  for (const [setting, rate] of [['slow', '0.8125'], ['mid', '1'], ['fast', '1.25']]) {
    await page.getByTestId(`setting-speed-${setting}`).click();
    await page.getByRole('button', { name: '念一次' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-voice-rate', rate);
  }
});

test('音檔暫時失敗退回朗讀，自動播放被擋不亂念，恢復後點聽固定錄音', async ({ page }) => {
  await page.addInitScript(() => {
    const root = document.documentElement;
    const record = (key: string, value: string) => (document.documentElement ?? root).setAttribute(key, value);
    const taiwanVoice = { lang: 'zh-TW', name: 'QA Taiwan' };
    let spoken = 0;
    // Pair the fake voice with a fake utterance; native setters only accept a real voice.
    class TestUtterance {
      lang = '';
      volume = 1;
      voice: typeof taiwanVoice | null = null;
      onend?: () => void;
      constructor(public text: string) {}
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: TestUtterance });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      cancel() {}, resume() {}, getVoices() { return [taiwanVoice]; },
      speak(u: TestUtterance) {
        if (u.volume === 0) return; // The gesture's muted warm-up is not narration.
        record('data-spoken', u.text);
        record('data-spoken-lang', u.voice?.lang ?? '');
        record('data-spoken-count', String(++spoken));
        queueMicrotask(() => u.onend?.());
      },
      addEventListener() {}, removeEventListener() {},
    }});
    let attempts = 0;
    HTMLMediaElement.prototype.play = function () {
      if (!this.src.includes('k1-l01-char-01.mp3')) return Promise.resolve();
      record('data-attempts', String(++attempts));
      if (attempts === 1) return Promise.reject(new DOMException('gesture required', 'NotAllowedError'));
      if (attempts === 2) return Promise.reject(new DOMException('transient recording failure', 'NetworkError'));
      record('data-recovered', 'true');
      return Promise.resolve();
    };
  });
  await page.goto(lesson);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-attempts', '1');
  await expect(html).not.toHaveAttribute('data-spoken-count', /.+/);
  const play = page.getByTestId('btn-say');
  await play.click();
  await expect(html).toHaveAttribute('data-attempts', '2');
  await expect(html).toHaveAttribute('data-spoken-count', '1');
  await expect(html).toHaveAttribute('data-spoken', '拍 拍手的拍');
  await expect(html).toHaveAttribute('data-spoken-lang', 'zh-TW');
  await expect(html).not.toHaveAttribute('data-recovered', 'true');
  await play.click();
  await expect(html).toHaveAttribute('data-attempts', '3');
  await expect(html).toHaveAttribute('data-recovered', 'true');
  await expect(html).toHaveAttribute('data-spoken-count', '1');
});

test('秋字的 Vivian 實際音檔照慢速與小音量設定播放',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('chinesewords-voice-note-seen','1');
    // iOS uses a Web Audio gain instead of relying on the media element's volume alone.
    const mediaGains = new WeakMap<HTMLMediaElement, GainNode>();
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      const result = Reflect.apply(connect, this, args);
      if (this instanceof MediaElementAudioSourceNode && args[0] instanceof GainNode) {
        mediaGains.set(this.mediaElement, args[0]);
      }
      return result;
    } as typeof AudioNode.prototype.connect;
    const original=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(this:HTMLMediaElement){
      const playing=this;
      playing.addEventListener('timeupdate',()=>{
        if(playing.currentTime>0 && new URL(playing.currentSrc).pathname.endsWith('/voice/k1-03/k1-l03-char-01.mp3')){
          const gain = mediaGains.get(playing);
          const effectiveVolume = playing.volume * (gain?.gain.value ?? 1);
          document.body.dataset.actualClip = [playing.playbackRate, Number(effectiveVolume.toFixed(3))].join('|');
          document.body.dataset.volumeRoute = gain ? 'webaudio' : 'element';
          if (gain) document.body.dataset.volumeContext = gain.context.state;
        }
      });
      return original.call(this);
    };
  });
  await page.goto('./#/settings');
  await page.getByTestId('setting-speed-slow').click();
  await page.getByTestId('setting-volume-quiet').click();
  await page.reload();
  await expect(page.getByTestId('setting-volume-quiet')).toHaveAttribute('aria-pressed','true');
  await page.goto('./#/lesson/k1-03');
  await page.getByTestId('station').first().click();
  await page.getByTestId('btn-say').click();
  await expect(page.locator('body')).toHaveAttribute('data-actual-clip','0.8125|0.35');
  const needsGain = await page.evaluate(() =>
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  await expect(page.locator('body')).toHaveAttribute('data-volume-route', needsGain ? 'webaudio' : 'element');
  if (needsGain) await expect(page.locator('body')).toHaveAttribute('data-volume-context', 'running');
});

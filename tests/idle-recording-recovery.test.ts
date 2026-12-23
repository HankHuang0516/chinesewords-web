import { afterEach, expect, test, vi } from 'vitest';

const base = '/AiHankApps/bpmf/b/test-build/';
const hashUrl = '/AiHankApps/bpmf/media/' + 'a'.repeat(64) + '.mp3';
const index = { version: 'fixture', files: { '爸爸': 'bpmf/sample.mp3' } };
const json = (data: unknown) => new Response(JSON.stringify(data));
const flush = () => new Promise<void>(resolve => setTimeout(resolve, 10));

async function setup(shared: boolean, taiwanVoice = false) {
  vi.resetModules();
  vi.stubEnv('BASE_URL', base);
  vi.stubEnv('VITE_CW_SHARED_MEDIA', shared ? '1' : '0');
  vi.stubGlobal('location', { hostname: 'localhost', origin: 'http://localhost' });
  const requests = vi.fn();
  vi.stubGlobal('fetch', requests);
  const speak = vi.fn();
  vi.stubGlobal('window', { speechSynthesis: {
    getVoices: () => taiwanVoice ? [{ lang: 'zh-TW', name: 'Taiwan' }] : [],
    speak, cancel: vi.fn(),
  } });
  vi.stubGlobal('SpeechSynthesisUtterance', class {
    constructor(public text: string) {}
  });
  const attempts = vi.fn<(url: string) => Promise<void>>().mockResolvedValue(undefined);
  let current: AudioFixture | undefined;
  class AudioFixture {
    src = '';
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    currentTime = 0;
    constructor() { current = this; }
    play() { return attempts(this.src); }
    pause() {}
  }
  vi.stubGlobal('Audio', AudioFixture);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  if (shared) {
    requests.mockResolvedValueOnce(json({ version: 1, entries: {
      'voice/bpmf/sample.mp3': hashUrl,
    } }));
    await (await import('../src/media/shared-media')).loadSharedMedia();
    requests.mockClear();
  }
  requests.mockImplementation(async () => json(index));
  return { requests, speak, attempts, current: () => current!,
    url: shared ? hashUrl : base + 'voice/bpmf/sample.mp3?v=fixture',
    ...await import('../src/speech/say') };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

test.each([true, false])('錄音首次播放拒絕，恢復後再次點聽可播同一錄音 (shared=%s)', async shared => {
  const ctx = await setup(shared, true);
  const unavailable = vi.fn();
  ctx.attempts.mockRejectedValueOnce(new DOMException('network failure', 'NetworkError'));
  ctx.say('爸爸', unavailable);
  await flush();
  expect(ctx.attempts.mock.calls).toEqual([[ctx.url]]);
  expect(ctx.speak).toHaveBeenCalledTimes(shared ? 0 : 1);
  expect(unavailable).toHaveBeenCalledTimes(shared ? 1 : 0);

  ctx.say('爸爸', unavailable);
  await flush();
  expect(ctx.requests).toHaveBeenCalledTimes(1);
  expect(ctx.attempts.mock.calls).toEqual([[ctx.url], [ctx.url]]);
  expect(ctx.speak).toHaveBeenCalledTimes(shared ? 0 : 1);
  expect(unavailable).toHaveBeenCalledTimes(shared ? 1 : 0);
});

test.each([true, false])('錄音載入事件錯誤後不自動重播，下一次點聽可復原 (shared=%s)', async shared => {
  const ctx = await setup(shared);
  const unavailable = vi.fn();
  ctx.say('爸爸', unavailable);
  await flush();
  ctx.current().onerror?.();
  await flush();
  expect(ctx.attempts.mock.calls).toEqual([[ctx.url]]);
  expect(unavailable).toHaveBeenCalledTimes(1);
  ctx.say('爸爸', unavailable);
  await flush();
  expect(ctx.attempts.mock.calls).toEqual([[ctx.url], [ctx.url]]);
  expect(unavailable).toHaveBeenCalledTimes(1);
  expect(ctx.speak).not.toHaveBeenCalled();
});

test('手勢限制仍不錯誤退回 TTS，下一次點聽可播', async () => {
  const ctx = await setup(false, true);
  const unavailable = vi.fn();
  ctx.attempts.mockRejectedValueOnce(new DOMException('gesture required', 'NotAllowedError'));
  ctx.say('爸爸', unavailable);
  await flush();
  expect(ctx.speak).not.toHaveBeenCalled();
  expect(unavailable).not.toHaveBeenCalled();
  ctx.say('爸爸', unavailable);
  await flush();
  expect(ctx.attempts.mock.calls).toEqual([[ctx.url], [ctx.url]]);
  expect(ctx.speak).not.toHaveBeenCalled();
});

test('取消後舊播放失敗不得觸發退回或干擾下一句', async () => {
  const ctx = await setup(true, true);
  const unavailable = vi.fn();
  let rejectOld!: (reason?: unknown) => void;
  ctx.attempts.mockImplementationOnce(() => new Promise<void>((_, reject) => { rejectOld = reject; }));
  ctx.say('爸爸', unavailable);
  await flush();
  ctx.say('爸爸', unavailable);
  await flush();
  rejectOld(new DOMException('old request failed', 'NetworkError'));
  await flush();
  expect(ctx.attempts.mock.calls).toEqual([[ctx.url], [ctx.url]]);
  expect(unavailable).not.toHaveBeenCalled();
  expect(ctx.speak).not.toHaveBeenCalled();
});

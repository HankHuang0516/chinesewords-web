import { afterEach, expect, test, vi } from 'vitest';

const base = '/AiHankApps/bpmf/b/test-build/';
const hashUrl = '/AiHankApps/bpmf/media/' + 'a'.repeat(64) + '.mp3';
const index = { version: 'fixture', files: { '爸爸': 'bpmf/sample.mp3' } };
const json = (data: unknown) => new Response(JSON.stringify(data));
const flush = () => new Promise<void>(resolve => setTimeout(resolve, 10));

async function setup(shared: boolean) {
  vi.resetModules();
  vi.stubEnv('BASE_URL', base);
  vi.stubEnv('VITE_CW_SHARED_MEDIA', shared ? '1' : '0');
  vi.stubGlobal('location', { hostname: 'localhost', origin: 'http://localhost' });
  const requests = vi.fn();
  vi.stubGlobal('fetch', requests);
  const speak = vi.fn();
  vi.stubGlobal('window', { speechSynthesis: {
    getVoices: () => [], speak, cancel: vi.fn(),
  } });
  const play = vi.fn();
  class AudioFixture {
    src = '';
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    currentTime = 0;
    play() { play(this.src); return Promise.resolve(); }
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
  return { requests, speak, play, ...await import('../src/speech/say') };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

test.each([true, false])('索引首次 HTTP 503，恢復後點聽不須重整 (shared=%s)', async shared => {
  const ctx = await setup(shared);
  const unavailable = vi.fn();
  ctx.requests.mockResolvedValueOnce(new Response('', { status: 503 }));
  ctx.requests.mockImplementation(async () => json(index));
  ctx.say('爸爸', unavailable);
  await flush();
  expect(unavailable).toHaveBeenCalledTimes(1);
  expect(ctx.play).not.toHaveBeenCalled();
  expect(ctx.speak).not.toHaveBeenCalled();

  ctx.say('爸爸', unavailable);
  await flush();
  expect(ctx.requests).toHaveBeenCalledTimes(2);
  expect(ctx.play).toHaveBeenCalledWith(shared ? hashUrl : base + 'voice/bpmf/sample.mp3?v=fixture');
  expect(ctx.speak).not.toHaveBeenCalled();
});

test('共用索引第一次格式不正確時封鎖，修正後可恢復', async () => {
  const ctx = await setup(true);
  const unavailable = vi.fn();
  ctx.requests.mockResolvedValueOnce(json({ version: '', files: { '爸爸': 'bpmf/sample.mp3' } }));
  ctx.requests.mockImplementation(async () => json(index));
  ctx.say('爸爸', unavailable);
  await flush();
  expect(unavailable).toHaveBeenCalledTimes(1);
  expect(ctx.play).not.toHaveBeenCalled();
  expect(ctx.speak).not.toHaveBeenCalled();
  ctx.say('爸爸', unavailable);
  await flush();
  expect(ctx.play).toHaveBeenCalledWith(hashUrl);
});

test.each([true, false])('有效索引只下載一次，兩次點聽均播固定錄音 (shared=%s)', async shared => {
  const ctx = await setup(shared);
  ctx.requests.mockImplementation(async () => json(index));
  ctx.say('爸爸');
  await flush();
  ctx.say('爸爸');
  await flush();
  expect(ctx.requests).toHaveBeenCalledTimes(1);
  expect(ctx.play.mock.calls).toEqual(Array.from({length: 2}, () =>
    [shared ? hashUrl : base + 'voice/bpmf/sample.mp3?v=fixture']));
  expect(ctx.speak).not.toHaveBeenCalled();
});

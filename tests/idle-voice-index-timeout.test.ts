import { afterEach, expect, test, vi } from 'vitest';

const base = '/AiHankApps/bpmf/b/test-build/';
const hashUrl = '/AiHankApps/bpmf/media/' + 'a'.repeat(64) + '.mp3';
const index = { version: 'fixture', files: { '爸爸': 'bpmf/sample.mp3' } };
const json = (data: unknown) => new Response(JSON.stringify(data));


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
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

for (const shared of [true,false]) for(const body of [true,false]){
 test(`語音索引 ${shared?'shared':'legacy'} ${body?'JSON本文':'HTTP'} 卡住逾時，後續點聽可恢復且晚到索引無效`,async()=>{
  const c=await setup(shared);
  let signal:AbortSignal|undefined, finishLate!:()=>void;
  const late=new Promise<Response>(r=>{finishLate=()=>r(json({version:'old',files:{爸爸:'bpmf/stale.mp3'}}))});
  c.requests.mockImplementationOnce(async (_url:string,init?:RequestInit)=>{
   signal=init?.signal??undefined;
   if(shared)expect(init?.redirect).toBe('error');
   return body?{ok:true,json:async()=>(await late).json()}:late;
  });
  c.requests.mockImplementation(async()=>json(index));
  const unavailable=vi.fn();
  vi.useFakeTimers();
  c.say('爸爸',unavailable);await vi.advanceTimersByTimeAsync(14999);
  expect(c.requests).toHaveBeenCalledTimes(1);expect(c.play).not.toHaveBeenCalled();expect(unavailable).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  c.say('爸爸',unavailable);await vi.advanceTimersByTimeAsync(0);
  const expected=shared?hashUrl:base+'voice/bpmf/sample.mp3?v=fixture';
  expect(c.requests).toHaveBeenCalledTimes(2);
  expect(signal?.aborted).toBe(true);
  expect(unavailable).toHaveBeenCalledTimes(1);
  expect(c.play.mock.calls).toEqual([[expected]]);expect(c.speak).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  finishLate();await vi.advanceTimersByTimeAsync(0);
  expect(c.play.mock.calls).toEqual([[expected]]);
  c.say('爸爸',unavailable);await vi.advanceTimersByTimeAsync(0);
  expect(c.requests).toHaveBeenCalledTimes(2);expect(c.play.mock.calls).toEqual([[expected],[expected]]);
 });
}

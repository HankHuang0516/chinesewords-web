import { afterEach, expect, test, vi } from 'vitest';
const base = '/AiHankApps/chinesewords/b/test-build/';
const shared = (digit: string) => '/AiHankApps/chinesewords/media/' + digit.repeat(64) + '.webp';
const root = {version:2, entries:{'art/ui/star.webp':shared('a')}, shards:['k1-01']};
const shard = {version:1, entries:{'art/k1-01/word.webp':shared('b')}};
const response = (data: unknown) => new Response(JSON.stringify(data));
async function setup() {
  vi.resetModules(); vi.useFakeTimers();
  vi.stubEnv('VITE_CW_SHARED_MEDIA','production'); vi.stubEnv('BASE_URL',base);
  vi.stubGlobal('location',{hostname:'localhost', origin:'http://localhost', pathname:base});
  const request = vi.fn(); vi.stubGlobal('fetch',request);
  return {request,...await import('../src/media/shared-media')};
}
afterEach(() => {vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals();});
test.each(['root','lesson'] as const)('%s stalled headers: retry same URL, deduplicate lesson, never replace with late map', async target => {
  const {request,loadSharedMedia,loadLessonMedia,mediaUrl} = await setup();
  let release!: (r:Response)=>void;
  const old = new Promise<Response>(r=>{release=r;});
  if(target==='lesson'){request.mockResolvedValueOnce(response(root)); await loadSharedMedia();}
  const first = target==='root'?0:1;
  request.mockReturnValueOnce(old).mockResolvedValueOnce(response(target==='root'?root:shard));
  const pending = target==='root'?loadSharedMedia():Promise.all([loadLessonMedia('k1-01'),loadLessonMedia('k1-01')]);
  await vi.advanceTimersByTimeAsync(14_999);
  expect(request).toHaveBeenCalledTimes(first+1);
  await vi.advanceTimersByTimeAsync(1);
  expect(request).toHaveBeenCalledTimes(first+2);
  expect(request.mock.calls[first][1].signal.aborted).toBe(true);
  expect(request.mock.calls[first+1][0]).toBe(request.mock.calls[first][0]);
  expect(request.mock.calls[first+1][1].redirect).toBe('error');
  await pending;
  release(response({version:999,entries:{}}));
  await vi.advanceTimersByTimeAsync(0);
  expect(mediaUrl(target==='root'?'art/ui/star.webp':'art/k1-01/word.webp')).toBe(target==='root'?shared('a'):shared('b'));
  expect(vi.getTimerCount()).toBe(0);
});
test.each(['root','lesson'] as const)('%s stalled JSON body is retried', async target => {
  const {request,loadSharedMedia,loadLessonMedia,mediaUrl}=await setup();
  if(target==='lesson'){request.mockResolvedValueOnce(response(root));await loadSharedMedia();}
  const first=target==='root'?0:1;
  request.mockResolvedValueOnce({ok:true,json:()=>new Promise(()=>{})}).mockResolvedValueOnce(response(target==='root'?root:shard));
  const pending=target==='root'?loadSharedMedia():loadLessonMedia('k1-01');
  await vi.advanceTimersByTimeAsync(15_000);
  expect(request).toHaveBeenCalledTimes(first+2);
  expect(request.mock.calls[first][1].signal.aborted).toBe(true);
  await pending;
  expect(mediaUrl(target==='root'?'art/ui/star.webp':'art/k1-01/word.webp')).toBe(target==='root'?shared('a'):shared('b'));
  expect(vi.getTimerCount()).toBe(0);
});
test('exhausted shard timeouts evict pending; later entry recovers without legacy fallback',async()=>{
  const {request,loadSharedMedia,loadLessonMedia,mediaUrl}=await setup();
  request.mockResolvedValueOnce(response(root));
  await loadSharedMedia();
  request.mockImplementation(()=>new Promise(()=>{}));
  const result=loadLessonMedia('k1-01').catch(e=>e);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(request).toHaveBeenCalledTimes(3);
  expect((await result).message).toMatch(/timed out/);
  expect(request.mock.calls.slice(1).every(([,opt])=>opt.signal.aborted && opt.redirect==='error')).toBe(true);
  expect(()=>mediaUrl('art/k1-01/word.webp')).toThrow('Missing shared media entry');
  request.mockResolvedValueOnce(response(shard));
  await loadLessonMedia('k1-01');
  expect(mediaUrl('art/k1-01/word.webp')).toBe(shared('b'));
  expect(vi.getTimerCount()).toBe(0);
});

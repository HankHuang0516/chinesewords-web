import { afterEach, expect, test, vi } from 'vitest';

const base = '/AiHankApps/chinesewords/b/test-build/';
const shared = (suffix: string) => `/AiHankApps/chinesewords/media/${'a'.repeat(64)}${suffix}`;

async function setup(flag: string, hostname = 'localhost', buildBase = base) {
  vi.resetModules();
  vi.stubEnv('VITE_CW_SHARED_MEDIA', flag);
  vi.stubEnv('BASE_URL', buildBase);
  vi.stubGlobal('location', { hostname });
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  return { request, ...await import('../src/media/shared-media') };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('off: no map request and legacy version queries stay unchanged', async () => {
  const { request, loadSharedMedia, mediaUrl } = await setup('0', 'public.example');
  await loadSharedMedia();
  expect(request).not.toHaveBeenCalled();
  expect(mediaUrl('voice/bpmf/a.mp3.b64?v=106')).toBe(base + 'voice/bpmf/a.mp3.b64?v=106');
});

test('on: eligible paths use digest URL without legacy query, official audio and JSON remain versioned', async () => {
  const { request, loadSharedMedia, mediaUrl } = await setup('1');
  request.mockResolvedValue(new Response(JSON.stringify({version: 1, entries: {
    'art/ui/example.webp': shared('.webp'),
    'voice/bpmf/a.mp3.b64': shared('.mp3.b64'),
  }})));
  await loadSharedMedia();
  expect(request).toHaveBeenCalledWith(base + 'media-map.json', { redirect: 'error', signal: expect.any(AbortSignal) });
  expect(mediaUrl('art/ui/example.webp')).toBe(shared('.webp'));
  expect(mediaUrl('voice/bpmf/a.mp3.b64?v=106')).toBe(shared('.mp3.b64'));
  expect(mediaUrl('audio/bpmf/sym-b.mp3')).toBe(base + 'audio/bpmf/sym-b.mp3');
  expect(mediaUrl('voice/bpmf/index.json')).toBe(base + 'voice/bpmf/index.json');
  expect(() => mediaUrl('voice/bpmf/missing.mp3')).toThrow('Missing shared media entry');
});

test.each([
  ['https://localhost.evil.example', base],
  ['localhost', '/AiHankApps/chinesewords/'],
])('on: rejects host/base before fetching (%s %s)', async (host, buildBase) => {
  const { request, loadSharedMedia } = await setup('1', host, buildBase);
  await expect(loadSharedMedia()).rejects.toThrow('restricted');
  expect(request).not.toHaveBeenCalled();
});

test.each([
  `${shared('.mp3')}?v=2`,
  shared('.mp3'),
  `https://external.example${shared('.webp')}`,
])('on: rejects malformed/cross-origin manifest URL %s', async (url) => {
  const { request, loadSharedMedia } = await setup('1');
  request.mockResolvedValue(new Response(JSON.stringify({ version: 1, entries: {'art/example.webp': url} })));
  await expect(loadSharedMedia()).rejects.toThrow('Invalid shared media entry');
});

test('on: rejects map with no entries or case-folded duplicate paths', async () => {
  const { request, loadSharedMedia } = await setup('1');
  request.mockResolvedValueOnce(new Response(JSON.stringify({ version: 1, entries: {} })));
  await expect(loadSharedMedia()).rejects.toThrow('Invalid shared media map');
  request.mockResolvedValueOnce(new Response(JSON.stringify({version: 1, entries: {
    'art/a.webp': shared('.webp'), 'art/A.webp': shared('.webp'),
  }})));
  await expect(loadSharedMedia()).rejects.toThrow('Duplicate shared media path');
});

test('on: existing required art without a mapping fails, cannot resolve to legacy or data URL', async () => {
  const { request, loadSharedMedia, artMediaUrl } = await setup('1');
  request.mockResolvedValue(new Response(JSON.stringify({version: 1, entries: {
    'art/example.webp': shared('.webp'),
  }})));
  await loadSharedMedia();
  expect(() => artMediaUrl('art/ui/star.webp')).toThrow('Missing shared media entry');
});

test('elementary voice validates files and warm references across lesson folders', async () => {
  const {request,loadSharedMedia} = await setup('1');
  request.mockResolvedValue(new Response(JSON.stringify({version:1,entries:{
    'voice/k1-01/word.mp3.b64':shared('.mp3.b64'),
  }})));
  await loadSharedMedia();
  const {validateSharedVoiceIndex} = await import('../src/speech/voice-library');
  const valid = {version:'fixture', files:{拍:'k1-01/word.mp3.b64'}, warm:['k1-01/word.mp3.b64']};
  expect(validateSharedVoiceIndex(valid,'common')).toEqual(valid);
  expect(() => validateSharedVoiceIndex({version:'fixture',files:{},warm:[]},'common')).toThrow('Invalid versioned voice index');
  expect(() => validateSharedVoiceIndex({...valid,warm:['k1-01/missing.mp3']},'common')).toThrow('Missing shared media entry');
  expect(validateSharedVoiceIndex({version:'fixture',files:{},warm:[]},'k1-01').files).toEqual({});
});

const rootPath = '/AiHankApps/chinesewords/';
const v2Map = { version:2, entries:{'art/ui/star.webp':shared('.webp')}, shards:['common','k1-01'] };
test('production renders shell without fetching lesson maps, lazily loads one shard, and deduplicates concurrent calls', async () => {
  const { request, loadSharedMedia, loadLessonMedia, artMediaUrl, mediaUrl } = await setup('production','eclawbot.com');
  vi.stubGlobal('location', {hostname:'eclawbot.com',origin:'https://eclawbot.com',pathname:rootPath});
  request.mockResolvedValueOnce(Response.json(v2Map));
  await loadSharedMedia();
  expect(request.mock.calls.map(([url])=>url)).toEqual([base+'media-map.json']);
  expect(artMediaUrl('art/ui/star.webp')).toBe(shared('.webp'));
  expect(() => artMediaUrl('art/k1-01/word.webp')).toThrow('Missing shared media entry');
  request.mockResolvedValueOnce(Response.json({version:1,entries:{
    'art/k1-01/word.webp':shared('.webp'),'voice/k1-01/word.mp3.b64':shared('.mp3.b64'),
  }}));
  await Promise.all([loadLessonMedia('k1-01'), loadLessonMedia('k1-01')]);
  expect(request.mock.calls.map(([url])=>url)).toEqual([base+'media-map.json',base+'media-map/k1-01.json']);
  expect(artMediaUrl('art/k1-01/word.webp')).toBe(shared('.webp'));
  expect(mediaUrl('voice/k1-01/word.mp3.b64?v=1')).toBe(shared('.mp3.b64'));
  expect(mediaUrl('audio/official.mp3')).toBe(base+'audio/official.mp3');
});

test.each([
  ['eclawbot.com', 'http://eclawbot.com', rootPath],
  ['eclawbot.com', 'https://eclawbot.com:9999', rootPath],
  ['eclawbot.com.evil.example', 'https://eclawbot.com.evil.example', rootPath],
  ['eclawbot.com', 'https://eclawbot.com', '/AiHankApps/bpmf/'],
])('production rejects unsafe host/origin/path before fetching (%s %s %s)', async (hostname,origin,pathname) => {
  const { request, loadSharedMedia } = await setup('production',hostname);
  vi.stubGlobal('location',{ hostname, origin, pathname });
  await expect(loadSharedMedia()).rejects.toThrow('authorized elementary release');
  expect(request).not.toHaveBeenCalled();
});

test('production fails closed for a missing or mispartitioned lesson shard', async () => {
  const { request, loadSharedMedia, loadLessonMedia, mediaUrl } = await setup('production');
  vi.stubGlobal('location', {hostname:'localhost',origin:'http://localhost',pathname:rootPath});
  request.mockResolvedValueOnce(Response.json(v2Map));
  await loadSharedMedia();
  request.mockResolvedValueOnce(new Response('missing',{status:404}));
  await expect(loadLessonMedia('k1-01')).rejects.toThrow('HTTP 404');
  request.mockResolvedValueOnce(Response.json({version:1,entries:{'voice/common/word.mp3':shared('.mp3')}}));
  await expect(loadLessonMedia('k1-01')).rejects.toThrow('Invalid shared media entry');
  expect(() => mediaUrl('voice/k1-01/word.mp3')).toThrow('Missing shared media entry');
});

test('production voice never loads a cross-lesson shard just because common indexes it; selecting it requires its mapped file', async () => {
  const { request, loadSharedMedia } = await setup('production');
  vi.stubGlobal('location', {hostname:'localhost',origin:'http://localhost',pathname:rootPath,hash:'#/'});
  request.mockResolvedValueOnce(Response.json(v2Map));
  await loadSharedMedia();
  const {findRecording,preloadVoice}=await import('../src/speech/voice-library');
  preloadVoice(null);
  await Promise.resolve();
  expect(request.mock.calls.map(([url])=>url)).toEqual([base+'media-map.json']);
  request.mockResolvedValueOnce(Response.json({version:'fixture',files:{拍:'k1-01/word.mp3'},warm:['common/prompt.mp3']}));
  await expect(findRecording('新句')).resolves.toBeNull();
  expect(request.mock.calls.map(([url])=>url)).toEqual([base+'media-map.json',base+'voice/common/index.json']);
  request.mockResolvedValueOnce(Response.json({version:1,entries:{'voice/k1-01/word.mp3':shared('.mp3')}}));
  await expect(findRecording('拍')).resolves.toEqual({url:shared('.mp3'),key:'k1-01/word.mp3'});
  expect(request.mock.calls[request.mock.calls.length - 1]?.[0]).toBe(base+'media-map/k1-01.json');
});

// 2026-12-23：cw#470 的拼詞圖借用別課的圖，正式版只載自己那課的清單，一進拼詞頁就 Missing shared media entry、整頁當掉。
// 一般建置測不出來（不走共用圖音），是部署快檢擋下的。
test('production: another lesson\'s picture and word pictures load only their own small map, and failure falls back instead of throwing', async () => {
  const { request, loadSharedMedia, loadLessonMedia, loadArtMedia, hasMedia, artMediaUrl } = await setup('production', 'localhost');
  vi.stubGlobal('location', { hostname: 'localhost', origin: 'http://localhost', pathname: base });
  request.mockImplementation(async (url: string) => {
    const body: Record<string, unknown> = {
      'media-map.json': { version: 2, entries: { 'art/ui/example.webp': shared('.webp') }, shards: ['k1-05', 'hanlin-g1-a-l03', 'word-h'] },
      'media-map/k1-05.json': { version: 1, entries: { 'art/k1-05/own.webp': shared('.webp') } },
      'media-map/hanlin-g1-a-l03.json': { version: 1, entries: { 'art/hanlin-g1-a-l03/14g1zmr.webp': shared('.webp') } },
      'media-map/word-h.json': { version: 1, entries: { 'art/word/0hzsxms.webp': shared('.webp') } },
    };
    const name = String(url).slice(base.length);
    return name in body ? new Response(JSON.stringify(body[name])) : new Response('', { status: 404 });
  });
  await loadSharedMedia();
  await loadLessonMedia('k1-05');
  expect(() => artMediaUrl('art/hanlin-g1-a-l03/14g1zmr.webp')).toThrow('Missing shared media entry');   // 修前就是這樣當掉
  expect(hasMedia('art/hanlin-g1-a-l03/14g1zmr.webp')).toBe(false);
  expect(await loadArtMedia('hanlin-g1-a-l03/14g1zmr')).toBe(true);
  expect(artMediaUrl('art/hanlin-g1-a-l03/14g1zmr.webp')).toBe(shared('.webp'));
  expect(await loadArtMedia('word/0hzsxms')).toBe(true);
  expect(artMediaUrl('art/word/0hzsxms.webp')).toBe(shared('.webp'));
  const calls = request.mock.calls.length;
  expect(await loadArtMedia('word/0hzsxms')).toBe(true);
  expect(request.mock.calls.length).toBe(calls);                     // 同一包只載一次
  expect(await loadArtMedia('word/0zzzzzz')).toBe(false);            // 沒有這一包
  expect(await loadArtMedia('word/0h11111')).toBe(false);            // 有這一包、沒有這張
  expect(await loadArtMedia('hanlin-g9-z-l99/x')).toBe(false);
});

test('off: art is always ready, no request', async () => {
  const { request, loadArtMedia, hasMedia } = await setup('0');
  expect(await loadArtMedia('word/0hzsxms')).toBe(true);
  expect(hasMedia('art/any/thing.webp')).toBe(true);
  expect(request).not.toHaveBeenCalled();
});

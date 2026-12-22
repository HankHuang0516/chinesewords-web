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
  expect(request).toHaveBeenCalledWith(base + 'media-map.json', { redirect: 'error' });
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

import { afterEach, expect, test, vi } from 'vitest';

const base = '/AiHankApps/bpmf/b/test-build/';
const shared = (suffix: string) => `/AiHankApps/bpmf/media/${'a'.repeat(64)}${suffix}`;

async function setup(flag: string, hostname = 'localhost', buildBase = base, origin = 'http://' + hostname) {
  vi.resetModules();
  vi.stubEnv('VITE_CW_SHARED_MEDIA', flag);
  vi.stubEnv('BASE_URL', buildBase);
  vi.stubGlobal('location', { hostname, origin });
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
  ['localhost', '/AiHankApps/bpmf/'],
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

test('on: rejects empty or malformed voice index but accepts a valid partial phrase index', async () => {
  const { sharedVoiceIndex } = await import('../src/speech/say');
  expect(() => sharedVoiceIndex({version: 'test', files: {}})).toThrow('Invalid versioned BPMF voice index');
  expect(() => sharedVoiceIndex({version: 'test', files: {phrase: 7}})).toThrow('Invalid versioned BPMF voice index');
  expect(sharedVoiceIndex({version: 'test', files: {phrase: 'bpmf/phrase.mp3.b64'}}).files.phrase)
    .toBe('bpmf/phrase.mp3.b64');
});

const productionMarker = {
  version: 2, app: 'bpmf', build: 'test-build', base, mode: 'shared', audience: 'production',
};

test.each([
  ['eclawbot.com', 'https://eclawbot.com'],
  ['127.0.0.1', 'http://127.0.0.1:4290'],
])('production reads the exact release marker before the map (%s)', async (hostname, origin) => {
  const { request, loadSharedMedia, mediaUrl } = await setup('production', hostname, base, origin);
  request.mockResolvedValueOnce(new Response(JSON.stringify(productionMarker)));
  request.mockResolvedValueOnce(new Response(JSON.stringify({ version: 1, entries: {'art/a.webp': shared('.webp')} })));
  await loadSharedMedia();
  expect(request.mock.calls).toEqual([
    [base + 'cw-shared-media-enabled.txt', { redirect: 'error', signal: expect.any(AbortSignal) }],
    [base + 'media-map.json', { redirect: 'error', signal: expect.any(AbortSignal) }],
  ]);
  expect(mediaUrl('art/a.webp')).toBe(shared('.webp'));
  expect(mediaUrl('audio/bpmf/sym-b.mp3')).toBe(base + 'audio/bpmf/sym-b.mp3');
});

test.each([
  ['eclawbot.com', 'http://eclawbot.com', base],
  ['eclawbot.com', 'https://eclawbot.com:444', base],
  ['eclawbot.com.example', 'https://eclawbot.com.example', base],
  ['eclawbot.com', 'https://eclawbot.com', '/AiHankApps/bpmf-write/b/test-build/'],
])('production denies a wrong origin or base before fetching (%s %s %s)', async (host, origin, buildBase) => {
  const { request, loadSharedMedia } = await setup('production', host, buildBase, origin);
  await expect(loadSharedMedia()).rejects.toThrow('restricted');
  expect(request).not.toHaveBeenCalled();
});

test.each([
  { version: 1, app: 'bpmf', base },
  { ...productionMarker, app: 'bpmf-write' },
  { ...productionMarker, build: 'other-build' },
  { ...productionMarker, base: '/AiHankApps/bpmf/b/other-build/' },
  { ...productionMarker, audience: 'local' },
  { ...productionMarker, mode: 'legacy' },
  { ...productionMarker, additional: true },
])('production stops before map when marker identity/mode is invalid (%j)', async (marker) => {
  const { request, loadSharedMedia } = await setup('production');
  request.mockResolvedValueOnce(new Response(JSON.stringify(marker)));
  await expect(loadSharedMedia()).rejects.toThrow('marker does not match');
  expect(request).toHaveBeenCalledTimes(1);
});

test('production fails closed on missing marker', async () => {
  const { request, loadSharedMedia, mediaUrl } = await setup('production');
  request.mockResolvedValueOnce(new Response('', { status: 404 }));
  await expect(loadSharedMedia()).rejects.toThrow('marker HTTP 404');
  expect(request).toHaveBeenCalledTimes(1);
  expect(() => mediaUrl('voice/bpmf/a.mp3')).toThrow('Missing shared media entry');
});

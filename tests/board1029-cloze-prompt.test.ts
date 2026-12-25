// 看板 #1029：挖空的題目先播「老師念整句、空格換成一聲叮」的錄音；沒有、或播不出來，才照舊把前後兩段分開念。
import { afterEach, expect, test, vi } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { enumerateEntrances } from '../scripts/voice-coverage.mjs';

const prompt = '這是你\u0000手';
const flush = (ms = 10) => new Promise<void>(resolve => setTimeout(resolve, ms));

async function setup(files: Record<string, string>) {
  vi.resetModules();
  vi.stubEnv('BASE_URL', '/x/');
  vi.stubEnv('VITE_CW_SHARED_MEDIA', '0');
  vi.stubGlobal('location', { hostname: 'localhost', hash: '#/lesson/k1-02/quiz' });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const scope = /voice\/([^/]+)\/index\.json/.exec(url)![1];
    return new Response(JSON.stringify({ version: 'v', files: scope === 'k1-02' ? files : {}, warm: [] }));
  }));
  const speak = vi.fn((u: { onend?: () => void }) => u.onend?.());
  vi.stubGlobal('window', { speechSynthesis: { getVoices: () => [{ lang: 'zh-TW', name: 'Taiwan' }], speak, cancel: vi.fn() } });
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  const played: string[] = [];
  const broken = new Set<string>();
  let current: { onended: (() => void) | null };
  vi.stubGlobal('Audio', class {
    src = ''; onended: (() => void) | null = null; onerror: (() => void) | null = null; currentTime = 0;
    constructor() { current = this; }
    async play() { const file = this.src.replace(/^.*voice\/|\?.*$/g, ''); played.push(file); if (broken.has(file)) throw new Error('壞檔'); }
    pause() {}
  });
  const { say, stopSaying } = await import('../src/speech/say');
  return { say, stopSaying, speak, played, broken, end: () => current.onended?.() };
}
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

test('有整句挖空錄音：只播那一段，不拆開、不用裝置的聲音', async () => {
  const ctx = await setup({ '這是你□手': 'k1-02/cloze.mp3', 這是你: 'k1-02/a.mp3', 手: 'k1-02/b.mp3' });
  const done = vi.fn();
  ctx.say(prompt, done);
  await flush();
  expect(ctx.played).toEqual(['k1-02/cloze.mp3']);
  expect(done).not.toHaveBeenCalled();
  ctx.end();
  await flush(350);
  expect(ctx.played).toEqual(['k1-02/cloze.mp3']);
  expect(ctx.speak).not.toHaveBeenCalled();
  expect(done).toHaveBeenCalledTimes(1);
});

test('沒有整句挖空錄音：照舊前段、停一下、後段', async () => {
  const ctx = await setup({ 這是你: 'k1-02/a.mp3', 手: 'k1-02/b.mp3' });
  const done = vi.fn();
  ctx.say(prompt, done);
  await flush();
  expect(ctx.played).toEqual(['k1-02/a.mp3']);
  ctx.end();
  await flush(100);
  expect(ctx.played).toHaveLength(1);
  await flush(300);
  expect(ctx.played).toEqual(['k1-02/a.mp3', 'k1-02/b.mp3']);
  ctx.end();
  expect(done).toHaveBeenCalledTimes(1);
});

test('整句挖空錄音播不出來：退回前後兩段，不會整題沒聲音', async () => {
  const ctx = await setup({ '這是你□手': 'k1-02/cloze.mp3', 這是你: 'k1-02/a.mp3', 手: 'k1-02/b.mp3' });
  ctx.broken.add('k1-02/cloze.mp3');
  ctx.say(prompt);
  await flush();
  expect(ctx.played).toEqual(['k1-02/cloze.mp3', 'k1-02/a.mp3']);
  ctx.end();
  await flush(350);
  expect(ctx.played).toEqual(['k1-02/cloze.mp3', 'k1-02/a.mp3', 'k1-02/b.mp3']);
});

test('離開題目以後才查到錄音，不會再出聲', async () => {
  const ctx = await setup({ '這是你□手': 'k1-02/cloze.mp3' });
  ctx.say(prompt);
  ctx.stopSaying();
  await flush();
  expect(ctx.played).toEqual([]);
  expect(ctx.speak).not.toHaveBeenCalled();
});

test('盤查照 App 的念法算：有整句挖空錄音只算一處，沒有才算前後兩段', () => {
  type Row = { scope: string; kind: string; text: string };
  const clue = (rows: Row[]) => rows.filter(r => r.scope === 'k1-02' && r.kind === 'quiz-clue').map(r => r.text);
  const before = clue(enumerateEntrances('.').rows);
  const after = clue(enumerateEntrances('.', () => true).rows);
  expect(before.some(t => t.includes('□'))).toBe(false);
  expect(after.length).toBeGreaterThan(0);
  expect(after.every(t => t.split('□').length === 2)).toBe(true);
});

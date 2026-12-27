// 看板 #1029：挖空的題目先播「老師念整句、空格換成一聲叮」的錄音；沒有、或播不出來，才照舊把前後兩段分開念。
import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { enumerateEntrances } from '../scripts/voice-coverage.mjs';

const prompt = '這是你\u0000手';
const flush = (ms = 10) => new Promise<void>(resolve => setTimeout(resolve, ms));

async function setup(files: Record<string, string>, indexDelay = 0) {
  vi.resetModules();
  vi.stubEnv('BASE_URL', '/x/');
  vi.stubEnv('VITE_CW_SHARED_MEDIA', '0');
  vi.stubGlobal('location', { hostname: 'localhost', hash: '#/lesson/k1-02/quiz' });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (indexDelay) await new Promise<void>(resolve => setTimeout(resolve, indexDelay));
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
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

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

test('沒有整句挖空錄音：空格的地方播一聲「叮」，前後兩段照念', async () => {
  const ctx = await setup({ 這是你: 'k1-02/a.mp3', 手: 'k1-02/b.mp3', '□': 'common/ding.mp3' });
  const done = vi.fn();
  ctx.say(prompt, done);
  await flush();
  ctx.end();
  await flush();
  ctx.end();
  await flush();
  expect(ctx.played).toEqual(['k1-02/a.mp3', 'common/ding.mp3', 'k1-02/b.mp3']);
  ctx.end();
  expect(done).toHaveBeenCalledTimes(1);
});

test('「叮」在共用錄音裡：每一課都查得到', () => {
  const { files } = JSON.parse(readFileSync('public/voice/common/index.json', 'utf8')) as { files: Record<string, string> };
  expect(files['□']).toBe('common/common-prompt-cloze-ding.mp3');
});

// 12/26：題庫挑戰的題目直接寫 □（選注音的題目把被問的字換成 □），跟上面同一種念法
test.each([250, 900])('題庫的 □ 也當空格：整句或分段，索引延遲 %ims 時不漏念、不念 □', async (indexDelay) => {
  vi.useFakeTimers();
  const line = '「□」在本課例句「他緊張得一直吞□，說不出話來。」中的讀音是哪一個？';
  const ctx = await setup({ [line]: 'k1-02/bank.mp3' });
  const recordedDone = vi.fn();
  ctx.say(line, recordedDone);
  await vi.advanceTimersByTimeAsync(0);
  expect(ctx.played).toEqual(['k1-02/bank.mp3']);
  expect(ctx.speak).not.toHaveBeenCalled();
  expect(recordedDone).not.toHaveBeenCalled();
  ctx.end();
  expect(recordedDone).toHaveBeenCalledTimes(1);

  // 250ms 可使舊 700ms 等待漏第二段；900ms 更慢。用虛擬時間控制兩個空格各 300ms 的停頓。
  const bare = await setup({}, indexDelay);
  const done = vi.fn();
  const spoken = () => bare.speak.mock.calls.map(([u]) => (u as unknown as { text: string }).text);
  bare.say(line, done);
  await vi.advanceTimersByTimeAsync(indexDelay - 1);
  expect(spoken()).toEqual([]);
  expect(done).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await vi.advanceTimersByTimeAsync(299);
  expect(spoken()).toEqual([]);
  await vi.advanceTimersByTimeAsync(1);
  expect(spoken()).toEqual(['在本課例句 他緊張得一直吞']);
  expect(done).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(299);
  expect(spoken()).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(spoken()).toEqual(['在本課例句 他緊張得一直吞', '說不出話來  中的讀音是哪一個']);
  expect(bare.played).toEqual([]);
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

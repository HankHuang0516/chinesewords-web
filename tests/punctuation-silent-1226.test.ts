// 看板 #1029 收尾：只有標點、沒有字的內容，不播錄音、也不叫裝置的聲音；開聲音鎖的那一次一定是音量 0。
import { afterEach, expect, test, vi } from 'vitest';

const flush = (ms = 10) => new Promise<void>(resolve => setTimeout(resolve, ms));

async function setup(files: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv('BASE_URL', '/x/');
  vi.stubEnv('VITE_CW_SHARED_MEDIA', '0');
  vi.stubGlobal('location', { hostname: 'localhost', hash: '#/lesson/k1-02/quiz' });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ version: 'v', files, warm: [] }))));
  const spoken: { text: string; volume: number }[] = [];
  const speak = (u: { text: string; volume: number; onend?: () => void }) => { spoken.push({ text: u.text, volume: u.volume }); u.onend?.(); };
  vi.stubGlobal('window', { speechSynthesis: { getVoices: () => [{ lang: 'zh-TW', name: 'Taiwan' }], speak, cancel: vi.fn(), resume: vi.fn() } });
  vi.stubGlobal('SpeechSynthesisUtterance', class { volume = 1; constructor(public text: string) {} });
  const played: string[] = [];
  vi.stubGlobal('Audio', class {
    src = ''; paused = true; volume = 1; currentTime = 0; onended: (() => void) | null = null;
    async play() { played.push(this.src); setTimeout(() => this.onended?.(), 0); }
    pause() {}
  });
  return { ...await import('../src/speech/say'), spoken, played };
}
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

test.each(['。', '……', '——', '？！', '「」', '…。', '．', '~'])('只有標點「%s」：完全不出聲，而且照樣往下走', async mark => {
  const ctx = await setup({ [mark]: 'k1-02/dot.mp3' });
  const done = vi.fn();
  ctx.say(mark, done);
  await flush();
  expect(ctx.spoken).toEqual([]);
  expect(ctx.played).toEqual([]);
  expect(done).toHaveBeenCalledTimes(1);
});

test('挖空在句尾、後面只剩標點：前面照念，標點不出聲', async () => {
  const ctx = await setup({ 我們一起: 'k1-02/a.mp3' });
  const done = vi.fn();
  ctx.say('我們一起\u0000……', done);
  await flush(400);
  expect(ctx.played).toHaveLength(1);
  expect(ctx.spoken).toEqual([]);
  expect(done).toHaveBeenCalledTimes(1);
});

test('有字、注音或數字的內容照舊會念', async () => {
  const ctx = await setup();
  for (const text of ['啦', 'ㄅ', '3', '𪹚']) { ctx.say(text); await flush(); }
  expect(ctx.spoken.map(u => u.text)).toEqual(['啦', 'ㄅ', '3', '𪹚']);
});

test('第一次碰畫面開聲音鎖：音量是 0，不會被聽到', async () => {
  const ctx = await setup();
  ctx.unlockSpeech();
  expect(ctx.spoken).toEqual([{ text: '。', volume: 0 }]);
});

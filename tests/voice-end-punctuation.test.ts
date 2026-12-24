// 12/25：例句寫「…竹筍湯。」、測驗寫「…竹筍湯」，以前差一個句號就找不到老師錄音，改用裝置的聲音念（全部課文 945 句）。
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const catalogs: Record<string, Record<string, string>> = {
  common: { 答對了: 'common/ok.mp3' },
  'k1-01': { '我們煮竹筍湯。': 'k1-01/soup.mp3', 你好嗎: 'k1-01/hi.mp3', '你好嗎？': 'k1-01/hi-ask.mp3', '。': 'k1-01/dot.mp3' },
};
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('VITE_CW_SHARED_MEDIA', '0');
  vi.stubGlobal('location', { hostname: 'localhost', hash: '#/lesson/k1-01/quiz' });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const scope = /voice\/([^/]+)\/index\.json/.exec(url)![1];
    return new Response(JSON.stringify({ version: 'v', files: catalogs[scope] ?? {}, warm: [] }));
  }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test('句尾有沒有句號，都找到同一段老師錄音', async () => {
  const { findRecording } = await import('../src/speech/voice-library');
  expect((await findRecording('我們煮竹筍湯'))?.key).toBe('k1-01/soup.mp3');
  expect((await findRecording('我們煮竹筍湯。'))?.key).toBe('k1-01/soup.mp3');
  expect((await findRecording('答對了！'))?.key).toBe('common/ok.mp3');
});
test('一字不差的優先；字不一樣、只有標點的不亂配', async () => {
  const { findRecording } = await import('../src/speech/voice-library');
  expect((await findRecording('你好嗎？'))?.key).toBe('k1-01/hi-ask.mp3');
  expect((await findRecording('你好嗎。'))?.key).toBe('k1-01/hi.mp3');
  expect(await findRecording('我們煮竹筍')).toBeNull();
  expect(await findRecording('？')).toBeNull();
});
test('全部課文：只差句尾標點的，一句都不能漏', async () => {
  const { recordingTexts } = await import('../src/speech/voice-library');
  const root = join(process.cwd(), 'public');
  const read = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));
  const common = read('voice/common/index.json').files as Record<string, string>;
  const bare = (text: string) => text.replace(/[。！？]+$/u, '');
  let rescued = 0;
  const missed: string[] = [];
  for (const file of readdirSync(join(root, 'content')).filter(name => /-(\d\d|l\d\d)\.json$/.test(name))) {
    const id = file.slice(0, -5);
    const lesson = read(`content/${file}`) as { quizzes?: { items?: { sentence?: string }[] }[] };
    const files = { ...common, ...(existsSync(join(root, `voice/${id}/index.json`)) ? read(`voice/${id}/index.json`).files : {}) } as Record<string, string>;
    const spoken = new Set(Object.keys(files).map(bare));
    for (const { sentence } of (lesson.quizzes ?? []).flatMap(quiz => quiz.items ?? [])) {
      if (!sentence || sentence in files || !spoken.has(bare(sentence))) continue;
      if (recordingTexts(sentence).some(key => key in files)) rescued += 1; else missed.push(`${id} ${sentence}`);
    }
  }
  expect(missed).toEqual([]);
  expect(rescued).toBeGreaterThan(900);
});

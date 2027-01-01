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
  // 還沒開放的課（index ready:false）沒有 voice index，不算漏接；開放後自動全查
  const readyIds = new Set((read('content/index.json') as { grades: { terms: { lessons: { id: string; ready: boolean }[] }[] }[] })
    .grades.flatMap(g => g.terms.flatMap(t => t.lessons)).filter(l => l.ready).map(l => l.id));
  for (const file of readdirSync(join(root, 'content')).filter(name => /-(\d\d|l\d\d)\.json$/.test(name))) {
    const id = file.slice(0, -5);
    if (!readyIds.has(id)) continue;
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
test('別課已經有老師錄音的字、詞、句，這一課也要接得到', () => {
  // 12/25 以前有 693 處沒接上（翰林二上的 108 張字卡整批都是），明明有錄音卻用裝置的聲音念。
  // 補法：在 docs/voice/manifest*.json 那一筆的 uses 加上這一課，再跑 node tools/check_voice.mjs --write-indexes。
  const root = join(process.cwd(), 'public');
  const read = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));
  const bare = (text: string) => text.replace(/[。！？]+$/u, '');
  const keys = (scope: string) => (existsSync(join(root, `voice/${scope}/index.json`)) ? Object.keys(read(`voice/${scope}/index.json`).files) : []).map(bare);
  // 還沒開放的課（index ready:false）沒有 voice index，不算漏接；開放後自動全查
  const readyIds = new Set((read('content/index.json') as { grades: { terms: { lessons: { id: string; ready: boolean }[] }[] }[] })
    .grades.flatMap(g => g.terms.flatMap(t => t.lessons)).filter(l => l.ready).map(l => l.id));
  const lessons = readdirSync(join(root, 'content')).filter(name => /^(k1b?-\d\d|(kangxuan|nani|hanlin)-g[1-6]-[ab]-l\d\d)\.json$/.test(name)).map(name => name.slice(0, -5)).filter(id => readyIds.has(id));
  const common = keys('common');
  const own = new Map(lessons.map(id => [id, new Set([...common, ...keys(id)])]));
  const anywhere = new Set([...own.values()].flatMap(set => [...set]));
  const unlinked: string[] = [];
  for (const id of lessons) {
    const lesson = read(`content/${id}.json`) as {
      chars: { say: string; words: { w: string }[]; sentences: { text: string }[] }[];
      quizzes?: { items?: { sentence?: string }[] }[];
      story: { pages: { text: string }[] };
    };
    const spoken = [
      ...lesson.chars.flatMap(c => [c.say, ...c.words.map(w => w.w), ...c.sentences.map(s => s.text)]),
      ...(lesson.quizzes ?? []).flatMap(quiz => (quiz.items ?? []).map(item => item.sentence ?? '')),
      ...lesson.story.pages.map(page => page.text),
    ];
    for (const text of new Set(spoken.map(bare).filter(Boolean))) if (!own.get(id)!.has(text) && anywhere.has(text)) unlinked.push(`${id} ${text}`);
  }
  expect(unlinked).toEqual([]);
});

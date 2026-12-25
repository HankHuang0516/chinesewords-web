// 看板 #1022：總複習「的」「啊」被裝置 TTS 念。
// 根因：voice-library routeScope() 只認 #/lesson/<id>，總複習 #/exam-review
// 落到 common（只有介面句），題目字音查不到錄音就落裝置 TTS。
// 修法：呼叫端帶該字所屬課 scope 查該課索引。
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const catalogs: Record<string, Record<string, string>> = {
  common: { '沒關係，等一下我們再寫一次。': 'common/common-prompt-dictation-again.mp3' },
  'k1-02': { '你的的的': 'k1-02/k1-l02-char-04.mp3', '好啊的啊': 'k1-02/k1-l02-char-09.mp3' },
};
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('VITE_CW_SHARED_MEDIA', '0');
  // 總複習路由：推不出課別
  vi.stubGlobal('location', { hostname: 'localhost', hash: '#/exam-review' });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const scope = /voice\/([^/]+)\/index\.json/.exec(url)![1];
    return new Response(JSON.stringify({ version: 'v', files: catalogs[scope] ?? {}, warm: [] }));
  }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test('總複習帶課 scope：「的」「啊」查得到該課錄音，不落裝置 TTS', async () => {
  const { findRecording } = await import('../src/speech/voice-library');
  expect((await findRecording('你的的的', 'k1-02'))?.key).toBe('k1-02/k1-l02-char-04.mp3');
  expect((await findRecording('好啊的啊', 'k1-02'))?.key).toBe('k1-02/k1-l02-char-09.mp3');
});

test('負控：不帶 scope（修前行為）查不到，證明檢查抓得到這個 bug', async () => {
  const { findRecording } = await import('../src/speech/voice-library');
  expect(await findRecording('你的的的')).toBeNull();
  expect(await findRecording('好啊的啊')).toBeNull();
  // common 介面句不帶 scope 照舊查得到
  expect((await findRecording('沒關係，等一下我們再寫一次。'))?.key)
    .toBe('common/common-prompt-dictation-again.mp3');
});

test('同類輕聲字：每一處 say 都接得到該課錄音；非老師只准變少', () => {
  const root = join(process.cwd(), 'public');
  const teacher = new Set(
    readFileSync(join(process.cwd(), 'docs/voice/teacher-files-20261225.txt'), 'utf8')
      .split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#')),
  );
  // 2026-12-25 盤查：這 3 支還不是老師聲音，等 Mac 補錄同名覆蓋；
  // 清單更新後只能減少，新增非老師要在這裡被抓到。
  const knownNonTeacher = new Set([
    'nani-g1-a-l03/nani-g1-a-l03-char-07.mp3', // 我的的的（翰林/南一的）
    'k1-02/k1-l02-char-09.mp3', // 好啊的啊
    'k1b-11/k1b-l11-char-08.mp3', // 好嗎的嗎
  ]);
  const targets = new Set(['的', '啊', '了', '嗎', '呢', '吧', '著', '們']);
  const unwired: string[] = [];
  const nonTeacher: string[] = [];
  let places = 0;
  for (const file of readdirSync(join(root, 'content')).filter(n => n.endsWith('.json') && n !== 'index.json')) {
    const id = file.slice(0, -5);
    const lesson = JSON.parse(readFileSync(join(root, 'content', file), 'utf8')) as
      { chars?: { char: string; say: string }[] };
    const hits = (lesson.chars ?? []).filter(c => targets.has(c.char));
    if (!hits.length) continue;
    const indexPath = join(root, `voice/${id}/index.json`);
    const files = existsSync(indexPath)
      ? (JSON.parse(readFileSync(indexPath, 'utf8')).files as Record<string, string>) : {};
    for (const c of hits) {
      places++;
      const recording = files[c.say];
      if (!recording) unwired.push(`${id} ${c.char} ${c.say}`);
      else if (!teacher.has(recording) && !knownNonTeacher.has(recording)) {
        nonTeacher.push(`${id} ${c.char} ${c.say} ${recording}`);
      }
    }
  }
  expect(places).toBeGreaterThanOrEqual(24);
  expect(unwired).toEqual([]);
  expect(nonTeacher).toEqual([]);
});

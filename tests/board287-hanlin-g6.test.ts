// 看板 #287：翰林六年級內容資料檔（#241/#254/#266/#279 匯入）全數檢查，
// 並證明故意缺字/錯注音/重複 id 會失敗（抽樣不算過）。本片未接 index/UI。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateHanlinG6 } from '../scripts/check-hanlin-g6.mjs';

const readJson = (rel: string) => JSON.parse(readFileSync(rel, 'utf-8'));
function loadAll() {
  const source = readJson('data/expansion/hanlin-g6-source.json');
  const lessons: Record<string, unknown> = {};
  for (const L of source.lessons) lessons[L.id] = readJson(`public/content/${L.id}.json`);
  return { source, lessons };
}

describe('board287 hanlin g6 content', () => {
  it('21 課逐筆與 #241 一致（書寫385/認讀0/語詞277，測驗704/聽寫662/故事21）', () => {
    const { errors, stats } = validateHanlinG6(loadAll());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({ lessons: 21, write: 385, words: 277, quiz: 704, dictation: 662, stories: 21, zhuyinChecked: 385 });
  });
  it('故意缺一字會失敗', () => {
    const input = loadAll();
    (input.lessons['hanlin-g6-a-l01'] as { chars: unknown[] }).chars.pop();
    expect(validateHanlinG6(input).errors.length).toBeGreaterThan(0);
  });
  it('故意改錯注音會失敗', () => {
    const input = loadAll();
    (input.lessons['hanlin-g6-a-l01'] as { chars: { zhuyin: string }[] }).chars[0].zhuyin = 'ㄅㄚ';
    expect(validateHanlinG6(input).errors.length).toBeGreaterThan(0);
  });
  it('故意重複 id 會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g6-a-l01'] as { quizBank: { id: string }[] };
    lesson.quizBank[1].id = lesson.quizBank[0].id;
    expect(validateHanlinG6(input).errors.length).toBeGreaterThan(0);
  });
  it('故意少一課會失敗', () => {
    const input = loadAll();
    delete input.lessons['hanlin-g6-b-l09'];
    expect(validateHanlinG6(input).errors.length).toBeGreaterThan(0);
  });
});

// 看板 #284：翰林三年級內容資料檔全數檢查＋故意改錯須失敗。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateHanlinG3 } from '../scripts/check-hanlin-g3-source.mjs';
const readJson = (rel: string) => JSON.parse(readFileSync(rel, 'utf-8'));
function loadAll() {
  const source = readJson('data/expansion/hanlin-g3-source.json');
  const lessons: Record<string, unknown> = {};
  for (const L of source.lessons) lessons[L.id] = readJson(`public/content/${L.id}.json`);
  return { source, content: readJson('data/expansion/hanlin-g3-content.json'), lessons };
}
describe('board284 hanlin g3', () => {
  it('24 課逐筆與 #235 一致（書寫356/認讀58/語詞270/測驗674/聽寫626/故事24）', () => {
    const { errors, stats } = validateHanlinG3(loadAll());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({ lessons: 24, write: 356, recognize: 58, words: 270, quiz: 674, dictation: 626, stories: 24 });
  });
  it('故意缺一字會失敗', () => {
    const input = loadAll();
    (input.lessons['hanlin-g3-a-l01'] as { chars: unknown[] }).chars.pop();
    expect(validateHanlinG3(input).errors.length).toBeGreaterThan(0);
  });
  it('故意錯注音會失敗', () => {
    const input = loadAll();
    (input.lessons['hanlin-g3-a-l01'] as { chars: { zhuyin: string }[] }).chars[0].zhuyin = 'ㄅㄚ';
    expect(validateHanlinG3(input).errors.length).toBeGreaterThan(0);
  });
  it('故意重複 id 會失敗', () => {
    const input = loadAll();
    input.content.quiz[1].id = input.content.quiz[0].id;
    expect(validateHanlinG3(input).errors.length).toBeGreaterThan(0);
  });
  it('故意少一課會失敗', () => {
    const input = loadAll();
    delete input.lessons['hanlin-g3-b-l12'];
    expect(validateHanlinG3(input).errors.length).toBeGreaterThan(0);
  });
});

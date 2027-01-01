// 看板 #283：翰林二年級內容資料檔（#233 來源 vs 內容檔）全數檢查，
// 並證明故意缺字/錯注音/重複 id 會失敗（抽樣不算過）。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateHanlinG2 } from '../scripts/check-hanlin-g2-content.mjs';
import { readJsonShared } from '../scripts/shared-data.mjs';

const readJson = (rel: string) => readJsonShared(rel);

function loadAll() {
  const source = readJson('data/expansion/hanlin-g2-source.json');
  const lessons: Record<string, unknown> = {};
  for (const L of source.lessons) lessons[L.id] = readJson(`data/expansion/hanlin-g2/${L.id}.json`);
  return { source, lessons, zhuyinDict: readJson('data/zhuyin-dict.json') };
}

describe('board283 hanlin g2 content', () => {
  it('24 課逐筆與來源一致（書寫428/認讀55/語詞236/例句664/測驗712/故事24/聽寫664）', () => {
    const { errors, stats } = validateHanlinG2(loadAll());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({
      lessons: 24, write: 428, recognize: 55, occurrences: 483,
      uniqueChars: 473, words: 236, sentences: 664, quizzes: 712,
      stories: 24, dictation: 664, zhuyinChecked: 482,
    });
  });

  it('故意缺一字會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g2-a-l01'] as { chars: unknown[] };
    lesson.chars = lesson.chars.slice(1);
    expect(validateHanlinG2(input).errors.length).toBeGreaterThan(0);
  });

  it('故意改錯注音會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g2-a-l01'] as { chars: { zhuyin: string }[] };
    lesson.chars[0].zhuyin = 'ㄅㄚ';
    expect(validateHanlinG2(input).errors.length).toBeGreaterThan(0);
  });

  it('故意重複測驗 id 會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g2-a-l01'] as { quizzes: { id: string }[] };
    lesson.quizzes[1].id = lesson.quizzes[0].id;
    expect(validateHanlinG2(input).errors.length).toBeGreaterThan(0);
  });

  it('故意少一課會失敗', () => {
    const input = loadAll();
    delete input.lessons['hanlin-g2-b-l12'];
    expect(validateHanlinG2(input).errors.length).toBeGreaterThan(0);
  });

  it('故意拿掉一課故事會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g2-a-l01'] as { story: unknown };
    lesson.story = null;
    expect(validateHanlinG2(input).errors.length).toBeGreaterThan(0);
  });
});

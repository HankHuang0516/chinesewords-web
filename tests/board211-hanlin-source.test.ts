// 看板 #211：翰林一年級來源對照（教育百科查證表 vs 課檔/index/books）全數檢查，
// 並證明故意改錯一字會失敗（抽樣不算過）。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateHanlinSource } from '../scripts/check-hanlin-source.mjs';

const readJson = (rel: string) => JSON.parse(readFileSync(rel, 'utf-8'));

function loadAll() {
  const source = readJson('data/expansion/hanlin-g1-source.json');
  const lessons: Record<string, unknown> = {};
  for (const L of source.lessons) lessons[L.id] = readJson(`public/content/${L.id}.json`);
  return {
    source,
    lessons,
    index: readJson('public/content/index.json'),
    books: readJson('data/expansion/books.json'),
    zhuyinDict: readJson('data/zhuyin-dict.json'),
  };
}

describe('board210 hanlin source', () => {
  it('19 課逐筆與來源一致（書寫262/認讀38/合計300/不重複295）', () => {
    const { errors, stats } = validateHanlinSource(loadAll());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({ lessons: 19, write: 262, recognize: 38, occurrences: 300, uniqueChars: 295, zhuyinChecked: 300 });
    expect(stats.words).toBeGreaterThan(0);
  });

  it('故意改錯分類會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g1-a-l01'] as { chars: { kind: string }[] };
    lesson.chars[0].kind = 'recognize';
    const { errors } = validateHanlinSource(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意改錯注音會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g1-a-l01'] as { chars: { zhuyin: string }[] };
    lesson.chars[0].zhuyin = 'ㄅㄚ';
    const { errors } = validateHanlinSource(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意拿掉來源語詞落點會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['hanlin-g1-a-l01'] as {
      chars: { textbookWords: string[]; mainWord: string[]; moreWords: string[][]; words: { w: string }[] }[];
    };
    for (const c of lesson.chars) {
      c.textbookWords = c.textbookWords.filter((w) => w !== '一起');
      if (c.mainWord[0] === '一起') c.mainWord = ['起立', 'ㄑㄧˇ.ㄌㄧˋ'];
      c.moreWords = c.moreWords.filter((w) => w[0] !== '一起');
      c.words = c.words.filter((w) => w.w !== '一起');
    }
    const { errors } = validateHanlinSource(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意少一課會失敗', () => {
    const input = loadAll();
    delete input.lessons['hanlin-g1-b-l12'];
    const { errors } = validateHanlinSource(input);
    expect(errors.length).toBeGreaterThan(0);
  });
});

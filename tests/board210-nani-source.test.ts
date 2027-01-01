// 看板 #210：南一一年級來源對照（教育百科查證表 vs 課檔/index/books）全數檢查，
// 並證明故意改錯一字會失敗（抽樣不算過）。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateNaniSource } from '../scripts/check-nani-source.mjs';
import { readJsonShared } from '../scripts/shared-data.mjs';

const readJson = (rel: string) => readJsonShared(rel);

function loadAll() {
  const source = readJson('data/expansion/nani-g1-source.json');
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

describe('board210 nani source', () => {
  it('20 課逐筆與來源一致（書寫258/認讀54/合計312/不重複299）', () => {
    const { errors, stats } = validateNaniSource(loadAll());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({ lessons: 20, write: 258, recognize: 54, occurrences: 312, uniqueChars: 299, zhuyinChecked: 312 });
    expect(stats.words).toBeGreaterThan(0);
  });

  it('故意改錯分類會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['nani-g1-a-l01'] as { chars: { kind: string }[] };
    lesson.chars[0].kind = 'recognize';
    const { errors } = validateNaniSource(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意改錯注音會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['nani-g1-a-l01'] as { chars: { zhuyin: string }[] };
    lesson.chars[0].zhuyin = 'ㄅㄚ';
    const { errors } = validateNaniSource(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意拿掉來源語詞落點會失敗', () => {
    const input = loadAll();
    const lesson = input.lessons['nani-g1-a-l01'] as {
      chars: { textbookWords: string[]; mainWord: string[]; moreWords: string[][]; words: { w: string }[] }[];
    };
    for (const c of lesson.chars) {
      c.textbookWords = c.textbookWords.filter((w) => w !== '向前');
      if (c.mainWord[0] === '向前') c.mainWord = ['小船', 'ㄒㄧㄠˇ.ㄔㄨㄢˊ'];
      c.moreWords = c.moreWords.filter((w) => w[0] !== '向前');
      c.words = c.words.filter((w) => w.w !== '向前');
    }
    const { errors } = validateNaniSource(input);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('故意少一課會失敗', () => {
    const input = loadAll();
    delete input.lessons['nani-g1-b-l12'];
    const { errors } = validateNaniSource(input);
    expect(errors.length).toBeGreaterThan(0);
  });
});

// 看板 #211：翰林一年級來源對照（教育百科查證表 vs 課檔/index/books）全數檢查，
// 並證明故意改錯一字會失敗（抽樣不算過）。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateHanlinSource } from '../scripts/check-hanlin-source.mjs';
import { readJsonShared } from '../scripts/shared-data.mjs';

const readJson = (rel: string) => readJsonShared(rel);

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

describe('board211 index 翰林 open 與 icon', () => {
  type Idx = {
    versions: { id: string; open: boolean }[];
    grades: { terms: { term: string; lessons: { id: string; ready: boolean; icon?: string; publisher?: string }[] }[] }[];
  };
  const check = (index: Idx): string[] => {
    const errors: string[] = [];
    if (!index.versions.find((v) => v.id === 'h')?.open) errors.push('翰林版未 open');
    for (const g of index.grades) {
      for (const t of g.terms) {
        const ready = t.lessons.filter((l) => l.ready);
        for (const l of ready) if (!l.icon) errors.push(`${l.id} 缺 icon`);
        // #220：icon 不重複以同一出版社為範圍
        for (const pub of new Set(ready.map((l) => l.publisher ?? 'kangxuan'))) {
          const icons = ready.filter((l) => (l.publisher ?? 'kangxuan') === pub).map((l) => l.icon);
          if (new Set(icons).size !== icons.length) errors.push(`${t.term}學期 icon 重複`);
        }
      }
    }
    return errors;
  };
  const clone = () => JSON.parse(JSON.stringify(readJson('public/content/index.json'))) as Idx;

  it('翰林一年級 open、ready 課 icon 齊全且同一學期不重複', () => {
    expect(check(clone())).toEqual([]);
  });

  it('故意把翰林鎖住會失敗', () => {
    const index = clone();
    index.versions.find((v) => v.id === 'h')!.open = false;
    expect(check(index)).toContain('翰林版未 open');
  });

  it('故意拿掉一課 icon 會失敗', () => {
    const index = clone();
    delete index.grades[0].terms[0].lessons.find((l) => l.id === 'hanlin-g1-a-l06')!.icon;
    expect(check(index)).toContain('hanlin-g1-a-l06 缺 icon');
  });

  it('故意重複 icon 會失敗', () => {
    const index = clone();
    const lessons = index.grades[0].terms[1].lessons;
    lessons.find((l) => l.id === 'hanlin-g1-b-l07')!.icon =
      lessons.find((l) => l.id === 'hanlin-g1-b-l11')!.icon;
    expect(check(index)).toContain('下學期 icon 重複');
  });
});

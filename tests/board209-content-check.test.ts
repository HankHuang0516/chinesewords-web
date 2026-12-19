import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateContent } from '../scripts/check-content.mjs';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';

// 看板 #209：全數檢查必須 (a) 現行一年級資料通過；
// (b) 故意放入舊缺漏資料時每一類都失敗（證明檢查器真的會擋）。

function loadRepo() {
  const readJson = (rel: string) => JSON.parse(readFileSync(rel, 'utf-8'));
  const index = readJson('public/content/index.json');
  const lessons: Record<string, unknown> = {};
  for (const grade of index.grades) {
    for (const term of grade.terms ?? []) {
      for (const entry of term.lessons) {
        if (entry.ready && entry.file) lessons[entry.id] = readJson(`public/${entry.file}`);
      }
    }
  }
  return {
    index,
    lessons,
    books: readJson('data/expansion/books.json'),
    voiceManifest: loadVoiceManifest('.'),
    allowedFallback: readJson('docs/voice/allowed-fallback.json'),
    artManifest: readJson('docs/art/manifest.json'),
  };
}

type AnyRecord = Record<string, any>;

function codes(input: AnyRecord): string[] {
  return validateContent(input as Parameters<typeof validateContent>[0]).errors.map((e) => e.code);
}

describe('看板 #209 全數內容檢查', () => {
  it('現行內容（一年級58課＋南一三年級24課＋南一四年級24課＋翰林五年級24課，130 課 2031 字）通過，僅 legacy 來源缺口警告', () => {
    const { errors, warnings, stats } = validateContent(loadRepo());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({ lessons: 130, chars: 2031, words: 4063, sentences: 2249, quizItems: 3154, storyPages: 738, books: 36 });
  it('現行內容（一年級58課＋翰林二年級24課＋南一三年級24課＋南一四年級24課，130 課 2073 字）通過，僅 legacy 來源缺口警告', () => {
    const { errors, warnings, stats } = validateContent(loadRepo());
    expect(errors).toEqual([]);
    expect(stats).toMatchObject({ lessons: 130, chars: 2073, words: 4146, sentences: 2291, quizItems: 2953, storyPages: 650, books: 36 });
    expect(warnings.map((w) => w.code)).toEqual(['legacy-source-gap', 'legacy-source-gap']);
  });

  const mutations: [string, string, (input: AnyRecord) => void][] = [
    ['缺課檔', 'missing-lesson', (i) => { delete i.lessons['k1-01']; }],
    ['index 重複課 ID', 'duplicate-lesson-id', (i) => {
      i.index.grades[0].terms[0].lessons.push({ ...i.index.grades[0].terms[0].lessons[0] });
    }],
    ['缺字（groups 蓋不住）', 'groups-mismatch', (i) => { i.lessons['k1-01'].chars.pop(); }],
    ['缺注音', 'missing-zhuyin', (i) => { i.lessons['k1-01'].chars[0].zhuyin = ''; }],
    ['缺部首', 'missing-radical', (i) => { i.lessons['k1-01'].chars[0].radical = ''; }],
    ['缺筆順', 'missing-stroke-order', (i) => { i.lessons['k1-01'].chars[0].hanziWriter.strokes = []; }],
    ['詞彙低於標桿', 'missing-words', (i) => { i.lessons['k1-01'].chars[0].words = i.lessons['k1-01'].chars[0].words.slice(0, 1); }],
    ['例句缺漏', 'missing-sentences', (i) => { i.lessons['k1-01'].chars[0].sentences = []; }],
    ['測驗題數低於標桿', 'missing-quiz-items', (i) => { i.lessons['k1-01'].quizzes[0].items.pop(); }],
    ['測驗答案不在選項', 'quiz-answer-not-in-options', (i) => { i.lessons['k1-01'].quizzes[0].items[0].answer = '不存在'; }],
    ['故事頁數低於標桿', 'missing-story-pages', (i) => { i.lessons['k1-01'].story.pages.pop(); }],
    ['語音缺漏', 'missing-voice', (i) => {
      const say = i.lessons['k1-01'].chars[0].say;
      i.voiceManifest.entries = i.voiceManifest.entries.filter((e: AnyRecord) => e.text !== say);
    }],
    ['圖片缺漏', 'missing-art-entry', (i) => {
      const art = i.lessons['k1-01'].chars[0].sentences[0].art;
      i.artManifest.entries = i.artManifest.entries.filter(
        (e: AnyRecord) => !(e.lesson === 'k1-01' && e.art === art),
      );
    }],
    ['登錄表缺冊', 'missing-book', (i) => {
      i.books.books = i.books.books.filter((b: AnyRecord) => b.bookId !== 'nani-g6-b');
    }],
    ['重複 bookId', 'duplicate-book-id', (i) => { i.books.books.push({ ...i.books.books[0] }); }],
    ['未查證來源標 live', 'unverified-source-live', (i) => {
      const book = i.books.books.find((b: AnyRecord) => b.bookId === 'hanlin-g3-a');
      book.status = 'live'; book.expectedLessonIds = [];
    }],
    ['未查證填課數', 'unverified-counts', (i) => {
      i.books.books.find((b: AnyRecord) => b.bookId === 'hanlin-g3-a').lessonCount = 12;
    }],
  ];

  it.each(mutations)('故意缺漏會失敗：%s', (_name, code, mutate) => {
    const input = structuredClone(loadRepo()) as AnyRecord;
    mutate(input);
    expect(codes(input)).toContain(code);
  });

  it('孤兒進度與不相容舊存檔會失敗', () => {
    const input = loadRepo();
    expect(codes({ ...input, progress: { version: 1, chars: { 'gone-99': {} } } }))
      .toContain('orphan-progress');
    expect(codes({ ...input, progress: { version: 99, chars: {} } }))
      .toContain('incompatible-progress');
    expect(codes({ ...input, progress: { version: 1, chars: { 'k1-01': {} } } }))
      .not.toContain('orphan-progress');
  });
});

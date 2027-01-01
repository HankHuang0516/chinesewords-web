import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateContent } from '../scripts/check-content.mjs';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';
import { assertExpectedCovers, emptyTotals, gradeKeyOfLessonId, loadExpected, sumExpected, METRICS } from './expected/load';
import { readJsonShared } from '../scripts/shared-data.mjs';

// 看板 #209：全數檢查必須 (a) 現行一年級資料通過；
// (b) 故意放入舊缺漏資料時每一類都失敗（證明檢查器真的會擋）。

function loadRepo() {
  const readJson = (rel: string) => readJsonShared(rel);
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
  it('現行內容（逐出版社年級預期檔＋全站加總兩層比對，#324）通過，僅 legacy 來源缺口警告', () => {
    const repo = loadRepo();
    const { errors, warnings, stats } = validateContent(repo);
    expect(errors).toEqual([]);
    const expected = loadExpected();
    const byGrade = new Map<string, ReturnType<typeof emptyTotals>>();
    for (const [id, raw] of Object.entries(repo.lessons)) {
      const lesson = raw as AnyRecord;
      const key = gradeKeyOfLessonId(id);
      const g = byGrade.get(key) ?? emptyTotals();
      g.lessons += 1;
      g.chars += lesson.chars.length;
      for (const c of lesson.chars) {
        g.strokes += c.hanziWriter.medians.length;
        g.words += c.words.length;
        g.sentences += c.sentences.length;
      }
      for (const q of lesson.quizzes ?? []) g.quizItems += q.items?.length ?? 0;
      g.storyPages += lesson.story?.pages?.length ?? 0;
      byGrade.set(key, g);
    }
    assertExpectedCovers(expected, new Set(byGrade.keys()));
    for (const [key, g] of byGrade) {
      for (const m of METRICS) expect(g[m], `${key} ${m}`).toBe(expected.get(key)![m]);
    }
    const tot = sumExpected(expected);
    expect(stats).toMatchObject({ lessons: tot.lessons, chars: tot.chars, words: tot.words, sentences: tot.sentences, quizItems: tot.quizItems, storyPages: tot.storyPages, books: 36 });
    expect(warnings.map((w) => w.code)).toEqual(['legacy-source-gap', 'legacy-source-gap']);
  });

  const mutations: [string, string, (input: AnyRecord) => void][] = [
    ['缺課檔', 'missing-lesson', (i) => { delete i.lessons['k1-01']; }],
    ['index 重複課 ID', 'duplicate-lesson-id', (i) => {
      i.index.grades[0].terms[0].lessons.push({ ...i.index.grades[0].terms[0].lessons[0] });
    }],
    ['缺字（groups 蓋不住）', 'groups-mismatch', (i) => { i.lessons['k1-01'].chars.pop(); }],
    ['念法只念單字、沒帶詞', 'say-word-not-in-table', (i) => { i.lessons['nani-g5-a-l01'].chars.find((c: AnyRecord) => c.char === '灘').say = '灘，灘'; }],
    ['念法的詞是課文切壞的', 'say-word-not-in-table', (i) => { i.lessons['nani-g3-a-l05'].chars.find((c: AnyRecord) => c.char === '轉').say = '轉，口轉的轉'; }],
    ['同一冊兩個字念起來一樣', 'say-same-sound', (i) => { i.lessons['hanlin-g5-b-l08'].chars.find((c: AnyRecord) => c.char === '婦').say = '婦，主婦的婦'; }],
    ['缺注音', 'missing-zhuyin', (i) => { i.lessons['k1-01'].chars[0].zhuyin = ''; }],
    ['缺部首', 'missing-radical', (i) => { i.lessons['k1-01'].chars[0].radical = ''; }],
    ['缺筆順', 'missing-stroke-order', (i) => { i.lessons['k1-01'].chars[0].hanziWriter.strokes = []; }],
    ['幾畫跟筆順筆數不一樣（有 strokeNote 也不行）', 'stroke-count-mismatch', (i) => { const c = i.lessons['k1-01'].chars[0]; c.strokeCount += 1; c.strokeNote = '字典多一畫'; }],
    ['筆數一樣但不是標準筆畫數', 'stroke-count-not-standard', (i) => { const c = i.lessons['k1-01'].chars[0]; c.strokeCount -= 1; c.hanziWriter.strokes.pop(); c.hanziWriter.medians.pop(); }],
    ['新的字還沒查筆畫數', 'stroke-count-unknown', (i) => { i.lessons['k1-01'].chars[0].char = '龘'; }],
    ['另一個讀音沒有例詞', 'other-reading-without-word', (i) => { i.lessons['k1-01'].chars[0].otherReadings = ['ㄍㄜˇ']; }],
    ['詞彙低於標桿', 'missing-words', (i) => { i.lessons['k1-01'].chars[0].words = i.lessons['k1-01'].chars[0].words.slice(0, 1); }],
    ['例句缺漏', 'missing-sentences', (i) => { i.lessons['k1-01'].chars[0].sentences = []; }],
    ['測驗題數低於標桿', 'missing-quiz-items', (i) => { i.lessons['k1-01'].quizzes[0].items.pop(); }],
    ['測驗答案不在選項', 'quiz-answer-not-in-options', (i) => { i.lessons['k1-01'].quizzes[0].items[0].answer = '不存在'; }],
    ['故事頁數低於標桿', 'missing-story-pages', (i) => { i.lessons['k1-01'].story.pages.pop(); }],
    ['故事一頁停在逗號', 'story-page-cut', (i) => { const p = i.lessons['k1-01'].story.pages[0]; p.text = `${p.text.replace(/[。！？」]+$/u, '')}，`; }],
    ['故事一段話的引號拆成兩頁', 'story-page-cut', (i) => { i.lessons['k1-01'].story.pages[0].text = '媽媽說：「你好。'; }],
    ['故事半句已經改好、名單沒拿掉', 'story-cut-pending-stale', (i) => { for (const p of i.lessons['nani-g4-a-l01'].story.pages) p.text = '好。'; }],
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
    // #324：反向測試自己造假的未查證書，不依賴真年級查證狀態
    ['未查證來源標 live', 'unverified-source-live', (i) => {
      const slot = i.books.books[0]; i.books.books[0] = { bookId: slot.bookId, publisher: slot.publisher, grade: slot.grade, semester: slot.semester, status: 'live', legacyId: null, lessonCount: null, charCount: null, expectedLessonIds: [], source: { status: 'unverified', schoolYear: null, edition: null, url: null, bibliography: null, capturedAt: null, gaps: ['學年度未查證'] } };
    }],
    ['未查證填課數', 'unverified-counts', (i) => {
      const slot = i.books.books[0]; i.books.books[0] = { bookId: slot.bookId, publisher: slot.publisher, grade: slot.grade, semester: slot.semester, status: 'not-started', legacyId: null, lessonCount: 12, charCount: null, expectedLessonIds: null, source: { status: 'unverified', schoolYear: null, edition: null, url: null, bibliography: null, capturedAt: null, gaps: ['學年度未查證'] } };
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

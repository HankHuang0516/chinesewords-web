import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadSharedJson } from '../scripts/shared-data.mjs';
import {
  filterBooks,
  findOrphanProgress,
  formatBookId,
  formatLessonId,
  glyphId,
  lazyLoadPlan,
  legacyLessonIdToNew,
  migrateProgressToV2,
  newLessonIdToLegacy,
  normalizeLessonId,
  occurrenceId,
  parseBookId,
  parseLessonId,
  readingId,
  searchLessons,
  type BookRef,
} from '../src/data/catalog';

const books = (loadSharedJson('data/expansion/books.json') as { books: BookRef[] }).books;

describe('看板 #209 穩定 ID', () => {
  it('冊／課 ID 格式與解析', () => {
    expect(formatBookId('nani', 1, 'a')).toBe('nani-g1-a');
    expect(formatLessonId('hanlin-g3-b', 7)).toBe('hanlin-g3-b-l07');
    expect(parseBookId('hanlin-g6-b')).toEqual({ publisher: 'hanlin', grade: 6, semester: 'b' });
    expect(parseLessonId('nani-g2-a-l00')?.bookId).toBe('nani-g2-a');
    expect(parseBookId('nani-g7-a')).toBeNull();
    expect(parseLessonId('k1-01')).toBeNull();
    expect(() => formatBookId('nani', 7, 'a')).toThrow();
  });

  it('舊一年級 ID 雙向對映、不回收', () => {
    expect(legacyLessonIdToNew('k1-00')).toBe('kangxuan-g1-a-l00');
    expect(legacyLessonIdToNew('k1b-12')).toBe('kangxuan-g1-b-l12');
    expect(newLessonIdToLegacy('kangxuan-g1-b-l01')).toBe('k1b-01');
    expect(newLessonIdToLegacy('nani-g1-a-l01')).toBeNull();
    expect(normalizeLessonId('k1-03')).toBe('kangxuan-g1-a-l03');
    expect(normalizeLessonId('unknown')).toBeNull();
  });

  it('同字共用字形／讀音，課次脈絡分開', () => {
    expect(glyphId('行')).toBe('glyph:行');
    expect(readingId('行', 'ㄒㄧㄥˊ')).not.toBe(readingId('行', 'ㄏㄤˊ'));
    expect(occurrenceId('k1-01', '拍')).toBe('kangxuan-g1-a-l01:拍');
    expect(occurrenceId('nani-g1-a-l02', '拍')).not.toBe(occurrenceId('k1-01', '拍'));
  });

  it('登錄表恰 36 冊，未查證不填數量', () => {
    expect(books).toHaveLength(36);
    expect(new Set(books.map((b) => b.bookId)).size).toBe(36);
    for (const b of books.filter((x) => x.status === 'not-started')) {
      expect(b.lessonCount, b.bookId).toBeNull();
      expect(b.charCount, b.bookId).toBeNull();
      expect(b.source.gaps.length, b.bookId).toBeGreaterThan(0);
    }
    expect(books.filter((b) => b.status === 'live-legacy').map((b) => b.bookId))
      .toEqual(['kangxuan-g1-a', 'kangxuan-g1-b']);
  });

  it('篩選與搜尋', () => {
    expect(filterBooks(books, { publisher: 'nani' })).toHaveLength(12);
    expect(filterBooks(books, { grade: 6, semester: 'b' })).toHaveLength(3);
    expect(filterBooks(books, { query: '翰林' })).toHaveLength(12);
    const lessons = [
      { lessonId: 'k1-01', title: '拍拍手', chars: '拍手左右' },
      { lessonId: 'k1-03', title: '秋千', chars: '秋千和玩' },
    ];
    expect(searchLessons(lessons, '秋')).toHaveLength(1);
    expect(searchLessons(lessons, '拍')).toHaveLength(1);
    expect(searchLessons(lessons, '')).toHaveLength(2);
  });

  it('懶載入只載選定冊與課', () => {
    expect(lazyLoadPlan('nani-g1-a')).toEqual(['catalog-index', 'book-manifest:nani-g1-a']);
    expect(lazyLoadPlan('nani-g1-a', 'nani-g1-a-l01')).toContain('voice-scope:nani-g1-a-l01');
    expect(() => lazyLoadPlan('nope')).toThrow();
  });
});

describe('看板 #209 進度遷移與孤兒', () => {
  const v1 = {
    version: 1,
    chars: { 'k1-01': { 拍: { learnedAt: 'x' } }, 'gone-99': { 字: {} } },
    dictation: {},
    quizStars: { 'k1b-02': [3] },
    storyRead: { 'k1-01': true },
    quizMistakes: [{ lessonId: 'k1-01', itemIndex: 0, chose: '手', at: 'x' }],
    totalSeconds: 60,
  };

  it('v1→v2 換新 ID、未知課進 orphans 不丟棄、不改輸入', () => {
    const v2 = migrateProgressToV2(structuredClone(v1));
    expect(v2.version).toBe(2);
    expect(Object.keys(v2.chars as object)).toEqual(['kangxuan-g1-a-l01']);
    expect(Object.keys(v2.quizStars as object)).toEqual(['kangxuan-g1-b-l02']);
    expect(v2.quizMistakes?.[0].lessonId).toBe('kangxuan-g1-a-l01');
    expect(v2.orphans['chars:gone-99']).toBeTruthy();
    expect(v1.chars['k1-01']).toBeTruthy();
  });

  it('不相容版本直接失敗，不靜默清空', () => {
    expect(() => migrateProgressToV2({ version: 99 })).toThrow(/unsupported/);
  });

  it('孤兒進度偵測（legacy ID 視為已知）', () => {
    expect(findOrphanProgress(v1, ['k1-01', 'k1b-02'])).toEqual(['chars:gone-99']);
  });
});

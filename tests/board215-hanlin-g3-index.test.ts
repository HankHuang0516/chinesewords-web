// 看板 #215 open片：翰林三年級 index/books 開放（語音 #398、圖片 #399 已結案，24課 ready、books live）。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readJsonShared } from '../scripts/shared-data.mjs';
const readJson = (rel: string) => readJsonShared(rel);
const index = readJson('public/content/index.json');
const books = readJson('data/expansion/books.json').books;
const source = readJson('data/expansion/hanlin-g3-source.json');
describe('board215 hanlin g3 index wiring', () => {
  it('24 課入 index 且全 ready:true（open）', () => {
    const g3 = index.grades.find((g: any) => g.grade === 3);
    const hanlin = g3.terms.flatMap((t: any) => t.lessons).filter((l: any) => l.publisher === 'hanlin');
    expect(hanlin).toHaveLength(24);
    expect(hanlin.every((l: any) => l.ready === true)).toBe(true);
    expect(g3.lessonCount).toBe(48);
    expect(g3.charCount).toBe(771);
  });
  it('index 課名/生字與 #235 來源逐課一致', () => {
    const g3 = index.grades.find((g: any) => g.grade === 3);
    const byId = new Map(g3.terms.flatMap((t: any) => t.lessons).map((l: any) => [l.id, l]));
    for (const L of source.lessons) {
      const entry: any = byId.get(L.id);
      expect(entry, L.id).toBeTruthy();
      expect(entry.title).toBe(L.lesson.split('：').slice(1).join('：'));
      expect(entry.chars).toBe([...L.write, ...L.recognize].join(''));
      expect(entry.file).toBe(`content/${L.id}.json`);
    }
  });
  it('books 兩冊 live、來源 verified、數量 12 課/187+227 字', () => {
    for (const [sem, chars] of [['a', 187], ['b', 227]] as const) {
      const book = books.find((b: any) => b.bookId === `hanlin-g3-${sem}`);
      expect(book.status).toBe('live');
      expect(book.lessonCount).toBe(12);
      expect(book.charCount).toBe(chars);
      expect(book.expectedLessonIds).toHaveLength(12);
      expect(book.source.status).toBe('verified');
    }
  });
});

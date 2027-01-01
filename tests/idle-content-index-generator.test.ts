import { afterEach, expect, test } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildContentIndex } from '../scripts/gen-content-index.mjs';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function newRoot() {
  const root = mkdtempSync(join(tmpdir(), 'idle-index-'));
  roots.push(root);
  mkdirSync(join(root, 'data/content-index.d'), { recursive: true });
  mkdirSync(join(root, 'public/content'), { recursive: true });
  return root;
}

function fixture(root: string, name: string, options: {
  id?: string; grade?: number; term?: string; group?: number; order?: number;
  publisher?: string; version?: string; ready?: boolean; override?: string;
} = {}) {
  const { id = name, grade = 1, term = '上', group = 0, order = 0,
    publisher = 'kangxuan', version = '康軒', ready = true, override } = options;
  const lesson = { id, grade, term, version, lesson: 2, title: '測試課',
    theme: '課卡主題', chars: [{ char: '甲' }, { char: '乙' }] };
  const path = join(root, 'public/content', id + '.json');
  writeFileSync(path, JSON.stringify(lesson));
  writeFileSync(join(root, 'data/content-index.d', name + '.json'), JSON.stringify({
    grade, term, group, order, publisher, lessons: [{ id, file: 'content/' + id + '.json',
      ready, icon: 'test-icon', title: '不應採用的舊標題', chars: '舊', lesson: 99,
      ...(override ? { theme: override } : {}) }],
  }));
  return { path, lesson };
}

test('多冊排序依年級、組序、出版社 order，而不是檔名排序', () => {
  const root = newRoot();
  fixture(root, 'a-grade2', { grade: 2 });
  fixture(root, 'b-second-publisher', { order: 1, publisher: 'hanlin', version: '翰林' });
  fixture(root, 'c-later-term', { term: '下', group: 1 });
  fixture(root, 'z-first-publisher', { order: 0 });
  const result = buildContentIndex(root);
  expect(result.grades.map((g: any) => g.grade)).toEqual([1, 2]);
  expect(result.grades[0].terms.map((t: any) => t.term)).toEqual(['上', '下']);
  expect(result.grades[0].terms[0].lessons.map((l: any) => l.id))
    .toEqual(['z-first-publisher', 'b-second-publisher']);
  expect(result.grades.map((g: any) => [g.lessonCount, g.charCount])).toEqual([[3, 6], [1, 2]]);
});

test('未開放課仍在索引但不改 ready；教材提供標題、生字與課序，冊檔可覆蓋主題', () => {
  const root = newRoot();
  fixture(root, 'unready', { ready: false, override: '冊檔主題' });
  fixture(root, 'ready', { order: 1 });
  const lessons = buildContentIndex(root).grades[0].terms[0].lessons;
  expect(lessons).toEqual([
    { id: 'unready', term: '上', lesson: 2, title: '測試課', chars: '甲乙', ready: false,
      theme: '冊檔主題', icon: 'test-icon', file: 'content/unready.json', publisher: 'kangxuan' },
    { id: 'ready', term: '上', lesson: 2, title: '測試課', chars: '甲乙', ready: true,
      theme: '課卡主題', icon: 'test-icon', file: 'content/ready.json', publisher: 'kangxuan' },
  ]);
});

test.each([
  ['id', 'different-id'],
  ['grade', 2],
  ['term', '下'],
  ['version', '南一'],
])('課檔 %s 與冊檔身分不符必須拒絕生成', (field, value) => {
  const root = newRoot();
  const { path, lesson } = fixture(root, 'test-lesson');
  writeFileSync(path, JSON.stringify({ ...lesson, [field]: value }));
  expect(() => buildContentIndex(root)).toThrow(new RegExp('test-lesson.*不符.*' + field));
});

test('同一個年級組序不可混入不同學期', () => {
  const root = newRoot();
  fixture(root, 'a-first', { term: '上', group: 0 });
  fixture(root, 'b-second', { term: '下', group: 0 });
  expect(() => buildContentIndex(root)).toThrow(/group 0 學期 下 與同組 上 不符/);
});

test('實際所有冊檔每一課逐筆保留 ready 與教材身分，無遺漏或多出', () => {
  const expected = new Map<string, unknown>();
  const dir = 'data/content-index.d';
  for (const filename of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const volume = JSON.parse(readFileSync(join(dir, filename), 'utf8'));
    for (const entry of volume.lessons) {
      const source = JSON.parse(readFileSync(join('public', entry.file), 'utf8'));
      expect(expected.has(entry.id)).toBe(false);
      expected.set(entry.id, {
        grade: volume.grade, term: volume.term, publisher: volume.publisher,
        file: entry.file, ready: entry.ready, title: source.title, lesson: source.lesson,
        chars: source.chars.map((c: { char: string }) => c.char).join(''),
      });
    }
  }
  expect(expected.size).toBeGreaterThan(0);
  for (const grade of buildContentIndex().grades) {
    for (const term of grade.terms) {
      for (const l of term.lessons) {
        expect({ grade: grade.grade, term: term.term, publisher: l.publisher, file: l.file,
          ready: l.ready, title: l.title, lesson: l.lesson, chars: l.chars }).toEqual(expected.get(l.id));
        expect(expected.delete(l.id)).toBe(true);
      }
    }
  }
  expect(expected.size).toBe(0);
});

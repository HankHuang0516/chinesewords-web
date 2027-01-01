import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  bookCharCount, bookLessons, collectScope, defaultRange, fitRange, lessonsLabel, rangeLabel, type ExamKind, type Term,
} from '../src/exam-review/review';
import { saveGrade, savedGrade, savedPublisher, saveVersionId } from '../src/settings/book-choice';
import type { LessonIndex } from '../src/data/types';

// 主代理 12/24：康軒一上只有首課＋第 1～6 課，畫面卻寫「第1–12課」，首課 10 個字也沒算進去。
const index = JSON.parse(readFileSync('public/content/index.json', 'utf8')) as LessonIndex;
const chars = (p: string, g: number, t: Term, kind: ExamKind) => {
  const range = defaultRange(g, t, kind);
  const fit = range && fitRange(index, p, g, t, range);
  return fit ? { label: rangeLabel(fit), count: collectScope(index, p, g, t, fit).chars.length } : null;
};

describe('考試範圍照每一冊實際的課', () => {
  it.each([
    ['kangxuan', '首課～第6課', 84],
    ['nani', '首課～第7課', 104],
    ['hanlin', '第1–7課', 87],
  ] as const)('%s 一年級上期末考整冊：%s、%i 字', (publisher, label, count) => {
    expect(chars(publisher, 1, '上', 'final')).toEqual({ label, count });
    // 首頁那一格的字數也用同一個算法
    expect(bookCharCount(index, publisher, 1, '上')).toBe(count);
    expect(chars(publisher, 1, '上', 'midterm')).toBeNull();
  });

  it('每一冊：寫出來的課真的有；沒有的冊回「沒有」', () => {
    let books = 0;
    for (const p of ['kangxuan', 'nani', 'hanlin']) for (const g of [1, 2, 3, 4, 5, 6]) for (const t of ['上', '下'] as Term[]) {
      const lessons = bookLessons(index, p, g, t).map((l) => l.lesson);
      for (const kind of ['midterm', 'final'] as ExamKind[]) {
        const range = defaultRange(g, t, kind);
        const fit = range && fitRange(index, p, g, t, range);
        if (!lessons.length) { expect(fit, `${p}${g}${t}`).toBeNull(); continue; }
        if (!fit) {
          // 一上沒有期中考；補冊中未開放（ready:false）的冊，範圍內沒有已開放課也回「沒有」
          const readyInRange = bookLessons(index, p, g, t).some((l) => l.ready && l.file && range && l.lesson >= range.from && l.lesson <= range.to);
          expect(readyInRange, `${p}${g}${t}${kind}`).toBe(false);
          continue;
        }
        expect(lessons, `${p}${g}${t}`).toContain(fit.from);
        expect(lessons, `${p}${g}${t}`).toContain(fit.to);
      }
      if (lessons.length) books += 1;
    }
    expect(books).toBe(27); // 康軒六下補冊中（看板卡1555）
  });

  it('範圍的寫法', () => {
    expect(rangeLabel({ from: 0, to: 0 })).toBe('首課');
    expect(rangeLabel({ from: 9, to: 9 })).toBe('第9課');
    expect(rangeLabel({ from: 7, to: 12 })).toBe('第7–12課');
    expect(lessonsLabel([1])).toBe('第1課');
    expect(lessonsLabel([7, 1, 3, 2, 0])).toBe('首課～第3課、第7課');
  });
});

describe('首頁選的版本、年級給家長頁和總複習當預設', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('沒選過＝康軒、沒有年級；選過就照選的；壞資料不採用', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); },
    });
    expect([savedPublisher(), savedGrade()]).toEqual(['kangxuan', null]);
    saveVersionId('h');
    saveGrade(3);
    expect([savedPublisher(), savedGrade()]).toEqual(['hanlin', 3]);
    for (const k of store.keys()) store.set(k, '99');
    expect([savedPublisher(), savedGrade()]).toEqual(['kangxuan', null]);
  });
});

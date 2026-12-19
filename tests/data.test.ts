import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readyLessons, type Lesson, type LessonIndex } from '../src/data/types';

const index = JSON.parse(readFileSync('public/content/index.json', 'utf-8')) as LessonIndex;
const ready = readyLessons(index);
const lessons = ready.map(
  (l) => JSON.parse(readFileSync(`public/${l.file}`, 'utf-8')) as Lesson,
);

describe('課程清單 index.json', () => {
  it('版本與年級照 index 畫：康軒、南一、翰林與一年級與六年級 open', () => {
    expect(index.versions.filter((v) => v.open).map((v) => v.name)).toEqual(['康軒版', '南一版', '翰林版']);
    expect(index.grades.filter((g) => g.open).map((g) => g.grade)).toEqual([1, 2, 3, 4, 5, 6]); // #213 翰林二年級、#214 南一三年級、#216 南一四年級、#218 南一五年級、#221 翰林六年級
    expect(index.grades.filter((g) => g.open).map((g) => g.grade)).toEqual([1, 2, 3, 4, 5, 6]); // #213 翰林二年級、#214 南一三年級、#216 南一四年級、#218 南一五年級、#220 南一六年級
    const g1 = index.grades[0];
    expect(g1.lessonCount).toBe(58);
    expect(g1.charCount).toBe(884);
    expect(g1.terms.map((t) => t.lessons.length)).toEqual([22, 36]);
  });

  it('ready 的課都有 file，沒 ready 的顯示準備中（無 file）', () => {
    for (const g of index.grades.filter((g) => g.open)) {
      for (const t of g.terms) {
        for (const l of t.lessons) {
          if (l.ready) expect(l.file, l.id).toBeTruthy();
        }
      }
    }
    expect(ready.length).toBeGreaterThanOrEqual(7);
  });

  it('ready 的課都有 icon 圖示，同一學期不重複', () => {
    for (const g of index.grades.filter((g) => g.open)) {
      for (const t of g.terms) {
        // icon 不重複以同一出版社同一學期為範圍（#220 六年級加入後跨版本可重複）
        const byPublisher = new Map<string, typeof t.lessons>();
        for (const l of t.lessons.filter((x) => x.ready)) {
          const pub = (l as { publisher?: string }).publisher ?? 'kangxuan';
          byPublisher.set(pub, [...(byPublisher.get(pub) ?? []), l]);
          expect(l.icon, l.id).toBeTruthy();
        }
        for (const [pub, ls] of byPublisher) {
          const icons = ls.map((l) => l.icon);
          expect(new Set(icons).size, `${pub} ${t.term}學期 icon 不重複`).toBe(icons.length);
        }
      }
    }
  });
});

describe('教材資料（ready 的課）', () => {
  it('每課生字數與 index 的 chars 一致', () => {
    lessons.forEach((lesson, i) => {
      expect(lesson.chars.map((c) => c.char).join('')).toBe(ready[i].chars);
    });
  });

  it('筆順 path 數 = hanziWriter.strokes 長度 = medians 數', () => {
    for (const lesson of lessons) {
      for (const c of lesson.chars) {
        expect(c.hanziWriter.medians.length, `${lesson.id} ${c.char}`).toBe(
          c.hanziWriter.strokes.length,
        );
        // strokeCount 是字典筆畫；「裡」等字字典多一畫，資料有 strokeNote 說明
        if (c.strokeCount !== c.hanziWriter.strokes.length) {
          expect(
            (c as { strokeNote?: string }).strokeNote,
            `${lesson.id} ${c.char} 應有 strokeNote`,
          ).toBeTruthy();
        }
      }
    }
  });

  it('groups 蓋住全部生字且不重複', () => {
    for (const lesson of lessons) {
      const grouped = lesson.groups.flat();
      expect([...grouped].sort()).toEqual(lesson.chars.map((c) => c.char).sort());
    }
  });

  it('詞語與例句 ruby 對得上文字，例句字卡上限（一年級≤7、二至五年級≤15、六年級≤20）', () => {
    for (const lesson of lessons) {
      for (const c of lesson.chars) {
        expect(c.words.length, `${c.char} words`).toBeGreaterThan(0);
        for (const w of c.words) {
          expect(w.ruby.map((r) => r.c).join('')).toBe(w.w);
        }
        expect(c.sentences.length, `${c.char} sentences`).toBeGreaterThan(0);
        for (const s of c.sentences) {
          expect(s.ruby.map((r) => r.c).join('')).toBe(s.text);
          const cards = s.ruby.filter((r) => r.z !== null);
          expect(cards.length).toBeLessThanOrEqual((/-g6-/.test(lesson.id)) ? 20 : (/-g[2345]-/.test(lesson.id)) ? 15 : 7); // #213/#214/#216/#218 二至五年級、#221 六年級例句較長
          expect(s.pic.length).toBeGreaterThan(0);
        }
        expect(c.say).toContain(c.char);
      }
    }
  });
});

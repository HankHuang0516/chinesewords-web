// 看板卡 1571 第 4 點：public/content/index.json 照每冊檔產生。
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildContentIndex } from '../scripts/gen-content-index.mjs';

type Idx = { grades: { grade: number; lessonCount: number; charCount: number; terms: { term: string; lessons: Record<string, unknown>[] }[] }[] };

describe('content index 每冊一檔產生', () => {
  it('產生結果跟現行 index.json 逐筆相同', () => {
    const built = buildContentIndex() as Idx;
    const current = JSON.parse(readFileSync('public/content/index.json', 'utf8')) as Idx;
    expect(built).toEqual(current);
    const lessons = built.grades.flatMap((g) => g.terms.flatMap((t) => t.lessons));
    expect(lessons.length).toBeGreaterThan(0);
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
    for (const g of built.grades) {
      const ls = g.terms.flatMap((t) => t.lessons);
      expect(g.lessonCount).toBe(ls.length);
      expect(g.charCount).toBe(ls.reduce((n, l) => n + String(l.chars).length, 0));
    }
  });

  it('同一課寫進兩冊檔就報錯並列出兩檔；ready 改自己冊檔就生效', () => {
    const root = mkdtempSync(join(tmpdir(), 'index1571-'));
    mkdirSync(join(root, 'data/content-index.d'), { recursive: true });
    mkdirSync(join(root, 'public/content'), { recursive: true });
    writeFileSync(join(root, 'public/content/k1-01.json'), JSON.stringify({
      id: 'k1-01', version: '康軒', grade: 1, term: '上', lesson: 1, title: '拍拍手',
      theme: '拍手遊戲', chars: [{ char: '拍' }, { char: '手' }],
    }));
    const vol = (ready: boolean) => JSON.stringify({
      publisher: 'kangxuan', grade: 1, term: '上', group: 0, order: 0,
      lessons: [{ id: 'k1-01', file: 'content/k1-01.json', icon: '👏', ready }],
    });
    writeFileSync(join(root, 'data/content-index.d/kangxuan-g1-a.json'), vol(false));
    const built = buildContentIndex(root) as Idx;
    expect(built.grades[0].terms[0].lessons[0]).toMatchObject({ id: 'k1-01', ready: false, chars: '拍手' });
    writeFileSync(join(root, 'data/content-index.d/kangxuan-g1-a-copy.json'), vol(true));
    expect(() => buildContentIndex(root)).toThrow(/k1-01 重複.*kangxuan-g1-a-copy\.json.*kangxuan-g1-a\.json/);
  });
});

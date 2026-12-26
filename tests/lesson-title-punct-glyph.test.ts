import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const index = JSON.parse(readFileSync('public/content/index.json', 'utf8'));
type Lesson = { id: string; title: string; file: string };
const lessons: Lesson[] = index.grades.flatMap((g: { terms: { lessons: Lesson[] }[] }) => g.terms.flatMap((t) => t.lessons));

describe('課名', () => {
  it('標點一律全形，課檔和目錄寫法相同', () => {
    expect(lessons.length).toBeGreaterThan(280);
    expect(lessons.filter((l) => /[!-/:-@[-`{-~]/.test(l.title)).map((l) => `${l.id} ${l.title}`)).toEqual([]);
    const differ = lessons.filter((l) => {
      const path = `public/content/${l.id}.json`;
      return existsSync(path) && JSON.parse(readFileSync(path, 'utf8')).title !== l.title;
    });
    expect(differ.map((l) => l.id)).toEqual([]);
  });

  it('裝置楷體沒有的罕用字都收進小字型', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const covered = new Set([...(css.match(/unicode-range: ([^;]+);/)?.[1] ?? '').matchAll(/U\+([0-9A-F]+)/g)].map((m) => parseInt(m[1], 16)));
    const rare = new Set(lessons.flatMap((l) => [...l.title]).map((c) => c.codePointAt(0)!).filter((n) => n > 0xffff));
    expect([...rare].filter((n) => !covered.has(n)).map((n) => String.fromCodePoint(n))).toEqual([]);
    expect(existsSync('public/fonts/kai-patch.woff')).toBe(true);
    for (const file of ['src/styles.css', 'src/ui/tokens.css']) expect(readFileSync(file, 'utf8')).toContain('"STKaiti", "CW Kai Patch", serif');
  });
});

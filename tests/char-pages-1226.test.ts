// 2026-12-26 巡檢：「道」寫 13 畫、動畫只寫 12 筆，全站 214 個字、118 課有同樣的問題；
// 另有 226 個「另一個讀音」只有注音沒有例詞。定稿在 data/stroke-fixes.json、data/other-readings.json。
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Lesson } from '../src/data/types';
import { medianToBoard, scoreDictation } from '../src/dictation/similarity';

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const lessons: Lesson[] = readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f)).map((f) => json(`public/content/${f}`));
const cards = lessons.flatMap((l) => l.chars.map((c) => ({ id: l.id, c })));
const fixes = json('data/stroke-fixes.json') as { counts: Record<string, string>; copy: Record<string, string>; patched: Record<string, unknown>; median_fixes: { char: string; stroke: number; old: number[][]; new: number[][] }[]; written_one_less: string };
const others = json('data/other-readings.json') as { fill: Record<string, Record<string, string[]>>; drop: Record<string, string[]> };

describe('幾畫＝筆順筆數', () => {
  it('每一課都一樣，而且是標準筆畫數', () => {
    const standard = new Map(Object.entries(fixes.counts).flatMap(([n, chars]) => [...chars].map((ch) => [ch, Number(n)] as const)));
    const wrong = cards.filter(({ c }) => new Set([standard.get(c.char), c.strokeCount, c.hanziWriter.strokes.length, c.hanziWriter.medians.length]).size > 1);
    expect(wrong.map(({ id, c }) => `${id} ${c.char}`)).toEqual([]);
    expect([standard.get('道'), standard.get('充'), standard.get('裡'), standard.get('神')]).toEqual([13, 5, 12, 9]);
    expect(standard.size).toBe([...Object.values(fixes.counts).join('')].length); // 同一個字不會寫兩個畫數
  });

  it('同一個字補的筆順，每一課都是同一份；清單跟課檔一致', () => {
    // 補的筆順再加上 12-27 照標準字形改過的那幾筆
    const shapes = JSON.parse(readFileSync('data/stroke-shapes.json', 'utf8')).chars as Record<string, Record<string, [string, number[][]]>>;
    const want = (char: string) => {
      const { strokes, medians } = structuredClone(fixes.patched[char]) as { strokes: string[]; medians: number[][][] };
      for (const [n, [outline, median]] of Object.entries(shapes[char] ?? {})) { strokes[+n - 1] = outline; medians[+n - 1] = median; }
      return { strokes, medians };
    };
    for (const { id, c } of cards) if (c.char in fixes.patched) expect({ strokes: c.hanziWriter.strokes, medians: c.hanziWriter.medians }, `${id} ${c.char}`).toEqual(want(c.char));
    expect(execFileSync('python3', ['tools/fix_char_pages.py', '.', '--check'], { encoding: 'utf8' })).toContain('PASS');
    expect(readFileSync('tools/fix_ruby.py', 'utf8')).toContain('fix_char_pages.run(');
  });

  it('中線轉角跑出筆畫的（照看到的字形描會被擋）都換掉了', () => {
    expect(fixes.median_fixes.map((f) => `${f.char}${f.stroke}`)).toEqual(['彎22', '犧17', '肅6']);
    for (const f of fixes.median_fixes) {
      const medians = cards.filter(({ c }) => c.char === f.char).map(({ c }) => c.hanziWriter.medians);
      expect(medians.some((m) => JSON.stringify(m[f.stroke - 1]) === JSON.stringify(f.new)), f.char).toBe(true);
      expect(medians.some((m) => JSON.stringify(m[f.stroke - 1]) === JSON.stringify(f.old)), f.char).toBe(false);
    }
  });

  it('換過筆順的字，照著寫一遍，聽寫一樣拿得到高分', () => {
    const changed = cards.filter(({ c }) => c.char in fixes.patched || c.char in fixes.copy);
    expect(new Set(changed.map(({ c }) => c.char)).size).toBe(223);
    for (const { id, c } of changed) {
      const drawn = c.hanziWriter.medians.map((stroke) => stroke.map(medianToBoard));
      expect(scoreDictation(c.hanziWriter.medians, drawn).score, `${id} ${c.char}`).toBeGreaterThanOrEqual(95);
    }
  });
});

describe('部首', () => {
  it('同一個字，每一課的部首都一樣；每是毋部、化是匕部（《國語辭典簡編本》）', () => {
    const radicals = new Map<string, Set<string>>();
    for (const { c } of cards) radicals.set(c.char, (radicals.get(c.char) ?? new Set()).add(c.radical));
    expect([...radicals].filter(([, r]) => r.size > 1).map(([ch, r]) => `${ch} ${[...r].join('／')}`)).toEqual([]);
    expect([radicals.get('每'), radicals.get('化')]).toEqual([new Set(['毋']), new Set(['匕'])]);
  });
});

describe('另一個讀音', () => {
  it('都有例詞、例詞裡有那個字；小學用不到的拿掉了，課文有用到的留著', () => {
    const missing = cards.flatMap(({ id, c }) => c.otherReadings.filter(([, words]) => !words?.length).map(([z]) => `${id} ${c.char} ${z}`));
    expect(missing).toEqual([]);
    for (const [ch, readings] of Object.entries(others.fill)) for (const [z, words] of Object.entries(readings)) for (const w of words) expect(w, `${ch} ${z}`).toContain(ch);
    const dropped = cards.flatMap(({ id, c }) => c.words.flatMap((w) => w.ruby
      .filter((r) => r.c === c.char && r.z !== null && others.drop[c.char]?.includes(r.z) && !c.otherReadings.some(([z]) => z === r.z))
      .map((r) => `${id} ${w.w} ${r.z}`)));
    expect(dropped).toEqual([]);
    expect([others.drop['滑'], others.drop['歪'], others.drop['蓋']]).toEqual([['ㄍㄨˇ'], ['ㄨㄞˇ'], ['ㄍㄜˇ']]);
  });
});

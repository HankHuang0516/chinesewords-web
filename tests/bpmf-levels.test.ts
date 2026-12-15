import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { artHash } from '../src/art/Art';

const names = ['ㄅㄆㄇ','ㄧㄚㄊㄉ','ㄨㄠㄝㄌ','ㄏㄩㄢㄈ','ㄋㄐㄓㄘ','ㄜㄟㄒㄔ','ㄕㄗㄤㄍ','ㄛㄞㄡㄑ','ㄖㄥㄎㄙ','ㄣㄦ'];
const expectedStrokeCounts = [[2,2,2,2],[1,2,4,2],[2,1,2,3],[3,2,3,2],[2,3,2,1],[4,1,2,2],[1,2]];
const read = (path: string) => JSON.parse(readFileSync(new URL(`../public/${path}`, import.meta.url), 'utf8'));
const exists = (path: string) => existsSync(new URL(`../public/${path}`, import.meta.url));

describe('幼稚園ㄅㄆㄇ關卡', () => {
  it('首頁索引依教材順序收齊 37 個各不重複的符號', () => {
    const grade = read('content/index.json').grades[0];
    const listed = grade.terms[0].lessons;
    expect(grade.lessonCount).toBe(10);
    expect(grade.charCount).toBe(37);
    expect(listed.map((l: { chars: string }) => l.chars)).toEqual(names);
    expect(listed.every((l: { ready: boolean }) => l.ready)).toBe(true);
    expect(new Set(names.join('')).size).toBe(37);
  });

  for (let level = 4; level <= 10; level++) {
    const id = `bpmf-${String(level).padStart(2, '0')}`;
    it(`第 ${level} 關的符號、筆順、讀音、封面和題圖可用`, () => {
      const audio = new Map(read('audio/bpmf/SOURCE.json').symbols.map((s: {symbol:string;file:string}) => [s.symbol, s.file]));
      const l = read(`content/${id}.json`);
      expect(l.id).toBe(id);
      expect(l.chars.map((c: { char: string }) => c.char).join('')).toBe(names[level - 1]);
      expect(l.chars.map((c: { strokeCount: number }) => c.strokeCount)).toEqual(expectedStrokeCounts[level - 4]);
      expect(exists(`art/${id}/cover.webp`)).toBe(true);
      for (const kind of ['phone','tablet']) expect(exists(`art/bg/map-${id}-${kind}.webp`)).toBe(true);
      for (const c of l.chars) {
        expect(c.say).toBe(`[[${audio.get(c.char)}]]${c.word}`);
        expect(exists(String(audio.get(c.char)))).toBe(true);
        expect(c.strokeCheck).toBe(true);
        expect(c.hanziWriter.strokes).toHaveLength(c.strokeCount);
        expect(c.hanziWriter.medians).toHaveLength(c.strokeCount);
        for (const path of c.hanziWriter.strokes) expect(path).toMatch(/^M .+ Z$/);
        for (const points of c.hanziWriter.medians) {
          expect(points.length).toBeGreaterThan(3);
          for (const [x, y] of points) {
            expect(x).toBeGreaterThan(0);
            expect(x).toBeLessThan(1024);
            expect(900 - y).toBeGreaterThan(0);
            expect(900 - y).toBeLessThan(1024);
          }
        }
      }
      const quiz = l.quizzes[0];
      expect(quiz.afterChars).toEqual([...names[level - 1]]);
      expect(new Set(quiz.items.map((item: { answer: string }) => item.answer))).toEqual(new Set(names[level - 1]));
      for (const item of quiz.items) {
        expect(item.options).toContain(item.answer);
        expect(exists(`art/${id}/${artHash(item.art)}.webp`)).toBe(true);
        expect(item.say.startsWith(`[[${audio.get(item.answer)}]]`)).toBe(true);
      }
    });
  }
});

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { artHash, lessonArtId } from '../src/art/Art';
import { optionConflicts, pictureQuizOptions, pictureQuizQuestions } from '../src/data/picture-quiz';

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

  const alike = ['ㄅㄆㄇㄈㄛㄡㄨ','ㄉㄊㄋㄌㄍㄎㄏㄜ','ㄐㄑㄒㄧㄩ','ㄓㄔㄕㄖㄗㄘㄙ','ㄞㄟㄝ','ㄠㄡㄛㄨ','ㄚㄢㄤㄣㄥ','ㄣㄥㄦㄜ','ㄈㄏ','ㄖㄌㄦ','ㄣㄋ','ㄐㄑㄒㄓㄔㄕㄗㄘㄙ'];
  it('小測驗每題 4 個選項：不夠的從前面學過的關卡補，補的不跟答案念起來像', () => {
    const zhuyin = new Map(JSON.parse(readFileSync(new URL('../src/data/bpmf-image-memory.json', import.meta.url), 'utf8'))
      .map((r: { word: string; wordZhuyin: string[] }) => [r.word, r.wordZhuyin.join('')]));
    names.forEach((own, i) => {
      const learned = names.slice(0, i).join('');
      const items = read(`content/bpmf-${String(i + 1).padStart(2, '0')}.json`).quizzes[0].items;
      items.forEach((item: { answer: string; options: string[]; art: string }, n: number) => {
        const at = `第 ${i + 1} 關第 ${n + 1} 題 ${item.answer}：${item.options.join('')}`;
        // 第 1 關只學過 3 個符號，前面沒有可以補的
        expect(new Set(item.options).size, at).toBe(i === 0 ? 3 : 4);
        expect(item.options, at).toContain(item.answer);
        for (const c of item.options.filter((o) => o !== item.answer)) {
          expect(zhuyin.get(item.art), at).not.toContain(c);
          if (own.includes(c)) continue;
          expect(learned, at).toContain(c);
          expect(alike.some((g) => g.includes(c) && g.includes(item.answer)), at).toBe(false);
        }
      });
    });
  });

  it('圖卡複習每題 3 個選項：不夠的從前面學過的關卡補，補的不跟答案念起來像、畫面像，圖都在', () => {
    const people = ['爸爸', '媽媽', '老師', '哥哥', '喝水', '耳朵'];
    names.forEach((own, i) => {
      const lesson = read(`content/bpmf-${String(i + 1).padStart(2, '0')}.json`);
      const learned = names.slice(0, i).join('');
      lesson.groups.forEach((_: string[], g: number) => pictureQuizQuestions(lesson, g).forEach((q, n) => {
        const options = pictureQuizOptions(lesson, g, n);
        const word = q.target.say.replace(/\[\[[^\]]*\]\]/g, '');
        const at = `第 ${i + 1} 關第 ${n + 1} 題 ${q.target.char}${word}：${options.map((o) => o.char + o.word).join('、')}`;
        expect(new Set(options.map((o) => o.char)).size, at).toBe(3);
        expect(options.map((o) => o.char), at).toContain(q.target.char);
        for (const o of options) {
          expect(existsSync(new URL(`../public/art/${lessonArtId(o.level, o.word)}.webp`, import.meta.url)), at).toBe(true);
          if (o.char === q.target.char) continue;
          expect(optionConflicts(q.target.char, word, o.char, o.word), at).toBe(false);
          if (own.includes(o.char)) continue;
          expect(learned, at).toContain(o.char);
          expect(alike.some((s) => s.includes(o.char) && s.includes(q.target.char)), at).toBe(false);
          expect(people.includes(o.word) && people.includes(word), at).toBe(false);
        }
      }));
    });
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

import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { Lesson, QuizItem } from '../src/data/types';
import { emptyProgress, migrate, recordQuiz } from '../src/progress/progress';
import { quizItemKey, quizPlayOrder, resolveQuizMistake, shownQuizMistakes, type QuizMistake } from '../src/progress/quiz-mistakes';

const read = (id: string) => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8')) as Lesson;
const lessons = readdirSync('public/content')
  .filter((f) => /^(k1|k1b|nani|hanlin)-.*\.json$/.test(f))
  .map((f) => read(f.slice(0, -5)))
  .filter((lesson) => Array.isArray(lesson.quizzes));
// 固定時鐘（看板卡1584）：舊版存檔的答錯時間戳，值本身不參與判定，
// 寫死是為了模擬既有存檔形狀，不隨執行日期改變。
const at = '2026-12-24T00:00:00.000Z';
const wrongChoices = (item: QuizItem) => item.options.filter((option) => option !== item.answer);
const old = (lessonId: string, quizIndex: number, itemIndex: number, chose: string): QuizMistake =>
  ({ lessonId, quizIndex, itemIndex, chose, at });

describe('看板 #963：家長頁的錯題要對到孩子真的答錯的那一題', () => {
  test('全部測驗、每一題、每個錯的選項：新紀錄對錯 0 筆', () => {
    let quizzes = 0;
    let checked = 0;
    const bad: string[] = [];
    for (const lesson of lessons) {
      lesson.quizzes.forEach((quiz, quizIndex) => {
        quizzes += 1;
        for (const item of quizPlayOrder(quiz.items)) {
          for (const chose of wrongChoices(item)) {
            checked += 1;
            // 跟測驗畫面一樣的寫法存檔，再經過存檔讀回
            const saved = migrate(JSON.parse(JSON.stringify(recordQuiz(emptyProgress(), lesson.id, quizIndex, 1, [
              { itemIndex: quiz.items.indexOf(item), item: quizItemKey(item), chose },
            ]))));
            const shown = resolveQuizMistake(lesson, saved.quizMistakes[0]);
            const target = shown && quiz.items[shown.itemIndex];
            if (!target || quizItemKey(target) !== quizItemKey(item)) bad.push(`${lesson.id}/${quizIndex}/${item.sentence}`);
          }
        }
      });
    }
    console.log(`測驗 ${quizzes} 份、答錯情況 ${checked} 種、對錯 ${bad.length} 筆`);
    expect(quizzes).toBeGreaterThan(1000);
    expect(bad).toEqual([]);
  });

  test('舊紀錄（只有第幾題）：不論當時是哪一種順序，都不會顯示成別題', () => {
    let hidden = 0;
    let changed = 0;
    const bad: string[] = [];
    for (const lesson of lessons) {
      lesson.quizzes.forEach((quiz, quizIndex) => {
        const played = quizPlayOrder(quiz.items);
        if (played.some((item, i) => item !== quiz.items[i])) changed += 1;
        for (const order of [quiz.items, played]) {
          order.forEach((item, itemIndex) => {
            for (const chose of wrongChoices(item)) {
              const shown = resolveQuizMistake(lesson, old(lesson.id, quizIndex, itemIndex, chose));
              if (!shown) { hidden += 1; continue; }
              if (quizItemKey(quiz.items[shown.itemIndex]) !== quizItemKey(item)) bad.push(`${lesson.id}/${quizIndex}/${itemIndex}/${chose}`);
            }
          });
        }
      });
    }
    console.log(`出題順序跟教材不同的測驗 ${changed} 份；舊紀錄分不出來而不顯示 ${hidden} 種`);
    expect(changed).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });

  test('k1-02 測驗 1 第 4 題：顯示「他是＿？」，不是「＿是你的手」', () => {
    const lesson = read('k1-02');
    const quiz = lesson.quizzes[0];
    const played = quizPlayOrder(quiz.items)[3];
    expect(played.sentence.slice(0, played.blank) + '＿' + played.sentence.slice(played.blank + 1)).toBe('他是＿？');
    const chose = quiz.items[3].answer; // 舊畫面會寫「他選了這，答案是這」
    const shown = resolveQuizMistake(lesson, old('k1-02', 0, 3, chose));
    if (shown) expect(quizItemKey(quiz.items[shown.itemIndex])).toBe(quizItemKey(played));
  });

  test('教材還沒載入：舊紀錄先不顯示；載不到：保留；教材改過找不到題目：不顯示', () => {
    const lesson = read('k1-02');
    const item = lesson.quizzes[0].items[0];
    const legacy = old('k1-02', 0, 0, wrongChoices(item)[0]);
    const recent = { ...legacy, item: quizItemKey(item) };
    expect(shownQuizMistakes([legacy, recent], {})).toEqual([recent]);
    expect(shownQuizMistakes([legacy, recent], { 'k1-02': null })).toEqual([legacy, recent]);
    expect(shownQuizMistakes([legacy, recent], { 'k1-02': lesson })).toEqual([legacy, recent]);
    expect(shownQuizMistakes([{ ...recent, item: '沒有這題|0|無' }], { 'k1-02': lesson })).toEqual([]);
  });
});

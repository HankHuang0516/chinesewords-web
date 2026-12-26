// 題庫挑戰內容（12/26 巡檢）：檢查規則在 scripts/check-quiz-bank.mjs。
// 這裡確認：現在的 3,498 題全過；把每一類的舊題目放回去一定會被抓到。
import { describe, expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { loadQuizBankInput, quizBankOptions, validateQuizBank } from '../scripts/check-quiz-bank.mjs';
import { quizBankChoices } from '../src/data/quiz-bank';
import type { Lesson } from '../src/data/types';

type Item = NonNullable<Lesson['quizBank']>[number];
const input = loadQuizBankInput(process.cwd()) as { lessons: Lesson[] };

/** 把一題換回舊的樣子，回傳這題被抓到的類別。 */
function codesWith(id: string, old: Partial<Item>): string[] {
  const lesson = input.lessons.find((l) => l.quizBank?.some((q) => q.id === id))!;
  expect(lesson, id).toBeTruthy();
  const quizBank = lesson.quizBank!.filter((q) => q.id === id).map((q) => ({ ...q, ...old }));
  const { errors } = validateQuizBank({ ...input, lessons: [{ ...lesson, quizBank }] });
  return [...new Set((errors as { code: string }[]).map((e) => e.code))];
}

describe('題庫挑戰內容', () => {
  it('3,498 題全部通過', () => {
    const { errors, stats } = validateQuizBank(input);
    expect((errors as { message: string }[]).map((e) => e.message)).toEqual([]);
    expect(stats.items).toBe(3498);
    expect(stats.zhuyinItems).toBe(696);
  });

  it('檢查用的選項跟畫面上出現的是同一組', () => {
    for (const lesson of input.lessons) {
      for (const item of lesson.quizBank ?? []) {
        expect([...quizBankOptions(lesson, item)].sort(), item.id).toEqual([...quizBankChoices(lesson, item)].sort());
      }
    }
  });

  it.each([
    ['注音題的選項是國字', 'h3-l01-c02', { options: ['肯', '仍', '即', '牆'], answer: '牆' }, 'zhuyin-options'],
    ['選詞題只剩一個字', 'h3-l01-w01', { options: ['仍', '村', '究', '潔'], answer: '潔' }, 'whole-word'],
    ['拼詞題只剩一個字', 'h3-l01-w02', { options: ['仍', '村', '究', '牆'], answer: '牆' }, 'whole-word'],
    ['「見課文」備註', 'n5a01w05', { stem: '熬夜趕報告後，他＿得睜不開眼。（空格首字讀音提示見課文）' }, 'note'],
    ['聽寫提示直接寫出答案', 'n5a01c03', { stem: '選出讀ㄇㄞˋ的字：爺爺邁著穩健的步伐走上山坡。', answer: '邁' }, 'answer-visible'],
    ['兩個選項都對', 'n5a01w05', { options: ['疲累', '一擁而上', '年邁', '疲倦'] }, 'also-correct'],
    ['讀音跟句子不合', 'h3-u09-c01', { stem: '聽一聽，選出讀ㄊㄧㄠˇ的字：我□了一本故事書來看。' }, 'reading-unreviewed'],
    ['讀音跟詞不合', 'n5b08c04', { stem: '吃飯要細細咀＿，對腸胃較好。（空格讀音：ㄐㄧㄠˊ）' }, 'reading'],
    ['四選一叫孩子寫出', 'h3-l01-c03', { stem: '聽寫：請寫出讀ㄅㄧˋ的字。例句：小貓靠著□邊慢慢走過。' }, 'note'],
    ['沒有例句又有同音字', 'nani-g2-a-l06-bank222-004', { options: ['撿', '減', '膠', '圾'] }, 'two-answers'],
    ['空格數跟答案不一樣長', 'hanlin-g4-a06-w01', { stem: '選出正確的語詞填入空格（首字「圖」）：□□裡很安靜，大家專心看書。' }, 'blank-length'],
  ])('舊題目會被抓到：%s', (_name, id, old, code) => {
    expect(codesWith(id, {})).toEqual([]);
    expect(codesWith(id, old as Partial<Item>)).toContain(code);
  });
});

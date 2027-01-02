// 題庫挑戰內容（12/26 巡檢）：檢查規則在 scripts/check-quiz-bank.mjs。
// 這裡確認：現在的 3,673 題全過（看板卡 1548 康軒三上第1–4課加 55 題、第5–8課加 60 題、第9–12課加 60 題）；把每一類的舊題目放回去一定會被抓到。
import { describe, expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { loadQuizBankInput, quizBankOptions, validateQuizBank } from '../scripts/check-quiz-bank.mjs';
import { choicePieces, quizBankChoices } from '../src/data/quiz-bank';
import { quizBankSpeech } from '../src/speech/quiz-bank-speech';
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
  it('3,673 題全部通過', () => {
    const { errors, stats } = validateQuizBank(input);
    expect((errors as { message: string }[]).map((e) => e.message)).toEqual([]);
    expect(stats.items).toBe(3673);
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
    ['拼句從詞中間切開', 'hanlin-g4-a01-s1', { stem: '把詞語排成正確的句子：島，岸邊有／許多椰子樹／船慢慢靠近小' }, 'sentence-cut'],
    ['拼句選項是代號', 'hanlin-g4-a01-s1', { stem: '拼句：把下面三段排成一句話。A「島，岸邊有」B「許多椰子樹」C「船慢慢靠近小」', options: ['A-B-C', 'C-A-B', 'A-C-B', 'B-A-C'], answer: 'C-A-B' }, 'sentence-options'],
    ['拼句換個說法也通', 'h6-u04-s2', { options: ['大自然的奧妙，值得我們用一生去探索。', '值得我們用一生去探索大自然的奧妙。', '大自然的奧妙，用一生去探索值得我們。', '用一生去探索值得我們大自然的奧妙。'] }, 'also-correct'],
    ['選項太長', 'h6-u04-s2', { options: ['大自然的奧妙，值得我們用一生去探索。', '值得我們大自然的奧妙，用一生去探索。', '大自然的奧妙，用一生去探索值得我們。', '用一生去探索大自然的奧妙，這件事情值得我們。'] }, 'option-length'],
  ])('舊題目會被抓到：%s', (_name, id, old, code) => {
    expect(codesWith(id, {})).toEqual([]);
    expect(codesWith(id, old as Partial<Item>)).toContain(code);
  });

  it('舊的念法（直接念題目）：448 題選注音會念出被問的字，另外 5 題例句裡又出現同一個字', () => {
    const { errors } = validateQuizBank({ ...input, speechOf: (item: Item) => item.stem });
    const list = errors as { code: string; id: string }[];
    expect(list.filter((e) => e.code === 'speech-answer')).toHaveLength(453);
    expect(list.filter((e) => e.code === 'speech-blank').length).toBeGreaterThan(400);
    // 只看字串、不看題型就換掉：聽寫、聽音選字會聽不到要找的讀音
    const blind = validateQuizBank({ ...input, speechOf: (item: Item) => quizBankSpeech(item).replace(/讀(作?)[ㄅ-ㄩˊˇˋ˙]+/u, '讀$1□') });
    expect((blind.errors as { code: string }[]).filter((e) => e.code === 'speech-reading').length).toBeGreaterThan(500);
  });

  it('同一課問兩次一樣的題目會被抓到', () => {
    const lesson = input.lessons.find((l) => l.id === 'nani-g6-b-l09')!;
    const first = lesson.quizBank!.find((q) => q.id.endsWith('-001'))!;
    const quizBank = lesson.quizBank!.map((q) => (q.id.endsWith('-009') ? { ...first, id: q.id } : q));
    const { errors } = validateQuizBank({ ...input, lessons: [{ ...lesson, quizBank }] });
    expect((errors as { code: string }[]).map((e) => e.code)).toEqual(['duplicate']);
  });

  it('拼句的選項都拆得成題目給的三段（畫面只在詞段之間換行），其他題型不拆', () => {
    for (const lesson of input.lessons) for (const item of lesson.quizBank ?? []) for (const option of item.options ?? []) {
      const pieces = choicePieces(item.stem, option);
      expect(pieces.join('')).toBe(option);
      expect(pieces.length, `${item.id} ${option}`).toBe(item.type === '拼句' && item.stem.includes('／') && [...item.answer].length > 4 ? 3 : 1);
    }
  });

  it('拼句的擺法不能照題號固定（舊四年級：第 1 題永遠 C-A-B）', () => {
    const lessons = input.lessons.filter((l) => l.id.startsWith('hanlin-g4-a-')).map((l) => ({
      ...l,
      quizBank: l.quizBank!.filter((q) => q.id.endsWith('-s1')).map((q) => ({ ...q, stem: '把詞語排成正確的句子：丙／甲／乙', options: ['甲乙丙。', '甲丙乙。', '乙甲丙。', '丙乙甲。'], answer: '甲乙丙。' })),
    }));
    const { errors } = validateQuizBank({ ...input, lessons });
    expect((errors as { code: string }[]).map((e) => e.code)).toEqual(['sentence-order-fixed']);
  });
});

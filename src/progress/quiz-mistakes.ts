import type { Lesson, QuizItem } from '../data/types';
import { questionSequence } from '../data/question-sequence';
import type { Progress } from './progress';

export type QuizMistake = Progress['quizMistakes'][number];

/** 題目的識別：用內容認題，不用第幾題（出題順序和教材順序不一定一樣）。 */
export const quizItemKey = (item: Pick<QuizItem, 'sentence' | 'blank' | 'answer'>): string =>
  `${item.sentence}|${item.blank}|${item.answer}`;

/** #905：同一輪 exact 同題只留一筆、同句不同空格不相鄰。測驗畫面和舊紀錄還原都用這一份。 */
export function quizPlayOrder(items: readonly QuizItem[]): QuizItem[] {
  return questionSequence(items, quizItemKey, (i) => i.sentence);
}

/**
 * 看板 #963：家長頁「測驗錯過的題目」用 itemIndex 到教材順序裡找題目，
 * 但 #905 之後存進去的是出題順序的第幾題，有 24 份測驗會對到別題。
 * - 新紀錄帶 item（題目內容），用它找回教材順序的位置；教材改過找不到就不顯示。
 * - 舊紀錄沒有 item，也不知道是哪一種順序：兩種順序是同一題才算數；不同題時，
 *   只有一題說得通（選的字在選項裡、又不是答案）才用那一題，否則不顯示。
 */
export function resolveQuizMistake(lesson: Lesson, mistake: QuizMistake): QuizMistake | null {
  const items = lesson.quizzes[mistake.quizIndex]?.items ?? [];
  if (mistake.item !== undefined) {
    const itemIndex = items.findIndex((item) => quizItemKey(item) === mistake.item);
    return itemIndex < 0 ? null : { ...mistake, itemIndex };
  }
  const authored = items[mistake.itemIndex];
  const played = quizPlayOrder(items)[mistake.itemIndex];
  if (authored && (!played || quizItemKey(authored) === quizItemKey(played))) {
    return mistake.chose === authored.answer ? null : mistake;
  }
  const possible = [authored, played].filter((item): item is QuizItem =>
    Boolean(item) && item.answer !== mistake.chose && item.options.includes(mistake.chose));
  if (possible.length !== 1) return null;
  const key = quizItemKey(possible[0]);
  return { ...mistake, itemIndex: items.findIndex((item) => quizItemKey(item) === key) };
}

/**
 * 給家長頁看的錯題：教材載入前，舊紀錄先不顯示（還不能確定是哪一題）；
 * 教材載不到時保留原紀錄，家長頁只會寫「第幾題、選了什麼」，不會配上別題的句子。
 */
export function shownQuizMistakes(
  mistakes: readonly QuizMistake[],
  lessons: Record<string, Lesson | null | undefined>,
): QuizMistake[] {
  return mistakes.flatMap((mistake) => {
    const lesson = lessons[mistake.lessonId];
    if (lesson === undefined) return mistake.item === undefined ? [] : [mistake];
    if (lesson === null) return [mistake];
    const resolved = resolveQuizMistake(lesson, mistake);
    return resolved ? [resolved] : [];
  });
}

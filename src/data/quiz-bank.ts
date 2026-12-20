import type { Lesson, QuizBankItem } from './types';

/** 看板 #637：quizBank 接上 runtime 的作答選項。
 * 有選項的題目照原選項；聽寫/聽寫提示原題無選項（433 題），
 * 以本課生字產生 3 個干擾字，答案與題幹不變。順序以題目 id 定種子洗牌。 */
export function quizBankChoices(lesson: Lesson, item: QuizBankItem): string[] {
  let options = [...(item.options ?? [])];
  if (!options.length) {
    const pool = lesson.chars.map((c) => c.char).filter((c) => c !== item.answer);
    const picked: string[] = [];
    let seed = [...item.id].reduce((n, ch) => (n * 31 + ch.codePointAt(0)!) >>> 0, 7);
    while (picked.length < 3 && pool.length) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      picked.push(pool.splice(seed % pool.length, 1)[0]);
    }
    options = [item.answer, ...picked];
  }
  let seed = [...`${lesson.id}/${item.id}`].reduce((n, ch) => (n * 31 + ch.codePointAt(0)!) >>> 0, 13);
  for (let i = options.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

/** runtime 可達題數：小測驗 + 題庫挑戰（#637 對帳口徑）。 */
export function runtimeQuizCount(lesson: Lesson): number {
  return lesson.quizzes.reduce((n, q) => n + q.items.length, 0) + (lesson.quizBank?.length ?? 0);
}

// 看板 #434：fix-hanlin-g3a-quiz-ruby.mjs 型別宣告（TS7016），形狀與實作一致。
export interface QuizItemLike {
  id: string;
  type: string;
  target: string;
  answer: string;
  sentence: string;
  stem?: string;
  blank: number;
  ruby: { c: string; z: string | null }[];
}
export function makeAnnotate(dict: {
  WD: Record<string, string>;
  ZYT: Record<string, string[]>;
}): (text: string, lessonZhuyin?: Record<string, string>) => { c: string; z: string | null }[];
export function fixQuizItem(
  item: QuizItemLike,
  annotate: (text: string, lessonZhuyin?: Record<string, string>) => { c: string; z: string | null }[],
  lessonZhuyin?: Record<string, string>,
): boolean;
export function validateQuizItem(item: QuizItemLike): string[];

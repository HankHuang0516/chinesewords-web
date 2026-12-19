// 看板 #283：check-hanlin-g2-content.mjs 型別宣告（TS7016），形狀與實作一致。
export function validateHanlinG2(input: {
  source: unknown;
  lessons: Record<string, unknown>;
  zhuyinDict: unknown;
}): {
  errors: string[];
  stats: {
    lessons: number;
    write: number;
    recognize: number;
    occurrences: number;
    words: number;
    sentences: number;
    quizzes: number;
    stories: number;
    dictation: number;
    zhuyinChecked: number;
    uniqueChars: number;
  };
};

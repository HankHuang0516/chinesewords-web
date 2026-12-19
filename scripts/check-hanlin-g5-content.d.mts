// 看板 #286：check-hanlin-g5-content.mjs 型別宣告（TS7016），形狀與實作一致。
export function validateHanlinG5Content(input: {
  source: unknown;
  lessons: Record<string, unknown>;
}): {
  errors: string[];
  stats: {
    lessons: number;
    write: number;
    recognize: number;
    occurrences: number;
    words: number;
    zhuyinChecked: number;
    examples: number;
    quizzes: number;
    stories: number;
    dictation: number;
    ids: number;
    uniqueChars: number;
  };
};

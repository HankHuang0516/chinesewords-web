// 看板 #218：check-nani-g5-content.mjs 型別宣告（TS7016），形狀與實作一致。
export function validateNaniG5Content(input: {
  source: unknown;
  lessons: Record<string, unknown>;
  index?: unknown;
  books?: unknown;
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
    quizGroups: number;
    quizBank: number;
    glyphCovered: number;
    glyphMissing: number;
    strokeMismatch: number;
    stories: number;
    dictation: number;
    ids: number;
    uniqueChars: number;
    radicalNull: number;
    rubyNull: number;
  };
};

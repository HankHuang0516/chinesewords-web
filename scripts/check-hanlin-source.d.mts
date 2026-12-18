// 看板 #211：check-hanlin-source.mjs 型別宣告（TS7016），形狀與實作一致。
export function validateHanlinSource(input: {
  source: unknown;
  lessons: Record<string, unknown>;
  index: unknown;
  books: unknown;
  zhuyinDict: unknown;
}): {
  errors: string[];
  stats: {
    lessons: number;
    write: number;
    recognize: number;
    occurrences: number;
    words: number;
    zhuyinChecked: number;
    uniqueChars: number;
  };
};

// 看板 #211 修 CI 時一併補：check-nani-source.mjs 型別宣告（同 TS7016），形狀與實作一致。
export function validateNaniSource(input: {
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

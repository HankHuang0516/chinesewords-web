// 看板 #284：check-hanlin-g3-source.mjs 型別宣告（TS7016），形狀與實作一致。
export function validateHanlinG3(input: {
  source: unknown;
  content: unknown;
  lessons: Record<string, unknown>;
}): {
  errors: string[];
  stats: {
    lessons: number;
    write: number;
    recognize: number;
    words: number;
    quiz: number;
    dictation: number;
    stories: number;
  };
};

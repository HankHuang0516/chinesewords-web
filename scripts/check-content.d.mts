export const BENCHMARK: {
  wordsPerChar: number;
  sentencesPerChar: number;
  quizItemsPerGroup: number;
  quizOptions: number;
  storyPages: number;
};
export function validateContent(input: {
  index: unknown;
  lessons: Record<string, unknown>;
  books: unknown;
  voiceManifest: unknown;
  allowedFallback: unknown;
  artManifest: unknown;
  progress?: unknown;
}): {
  errors: { code: string; message: string }[];
  warnings: { code: string; message: string }[];
  stats: Record<string, number>;
};

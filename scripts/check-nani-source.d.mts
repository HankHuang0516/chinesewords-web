export function validateNaniSource(input: {
  source: { lessons: Record<string, any>[] };
  lessons: Record<string, any>;
  index: Record<string, any>;
  books: Record<string, any>;
  zhuyinDict: Record<string, any>;
}): { errors: string[]; stats: Record<string, number> };

export declare function validateHanlinG6(input: {
  source: { meta: { totals: { lessons: number; write: number; words: number } }; lessons: unknown[] };
  lessons: Record<string, unknown>;
}): { errors: string[]; stats: Record<string, number> };

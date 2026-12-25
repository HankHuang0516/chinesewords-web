import { migrate, type Progress } from './progress';
import { isExamSession } from '../exam-review/session-validation';

export function serializeProgress(progress: Progress): string {
  return JSON.stringify(progress, null, 2);
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const count = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
function optionalValues(value: unknown, validate: (entry: unknown) => boolean): boolean {
  return value === undefined || (record(value) && Object.values(value).every(validate));
}

export function deserializeProgress(data: string): Progress {
  const raw: unknown = JSON.parse(data);
  if (!record(raw) || raw.version !== 1
    || (raw.examSession !== undefined && raw.examSession !== null && !isExamSession(raw.examSession))
    || (raw.supporterConfirmed !== undefined && typeof raw.supporterConfirmed !== 'boolean')
    || (raw.totalSeconds !== undefined && !count(raw.totalSeconds))
    || !optionalValues(raw.storyRead, (v) => typeof v === 'boolean')
    || !optionalValues(raw.quizStars, (v) => Array.isArray(v) && v.every(n => n === null || (count(n) && n <= 3)))
    || !optionalValues(raw.chars, (lesson) => record(lesson) && Object.values(lesson).every(c =>
      record(c) && typeof c.learnedAt === 'string' && typeof c.lastPracticedAt === 'string' && count(c.writeCount) && count(c.mistakes)))
    || (raw.quizMistakes !== undefined && (!Array.isArray(raw.quizMistakes) || !raw.quizMistakes.every(m =>
      record(m) && typeof m.lessonId === 'string' && typeof m.chose === 'string' && typeof m.at === 'string'
      && count(m.quizIndex) && count(m.itemIndex))))) {
    throw new Error('INVALID_PROGRESS_BACKUP');
  }
  // Skipping an earlier quiz can leave a sparse array; JSON represents its
  // empty slots as null. A missing score is equivalent to zero on the map.
  const loaded = migrate(raw);
  return { ...loaded, quizStars: Object.fromEntries(Object.entries(loaded.quizStars)
    .map(([lesson, scores]) => [lesson, scores.map(score => score ?? 0)])) };
}

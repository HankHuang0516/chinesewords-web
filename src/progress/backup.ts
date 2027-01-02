import { migrate, type Progress } from './progress';

export function serializeProgress(progress: Progress): string {
  return JSON.stringify({ ...progress, backupApp: 'bpmf' }, null, 2);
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
    || (raw.supporterConfirmed !== undefined && typeof raw.supporterConfirmed !== 'boolean')
    || (raw.totalSeconds !== undefined && !count(raw.totalSeconds))
    || !optionalValues(raw.storyRead, (v) => typeof v === 'boolean')
    || !optionalValues(raw.startedAt, (v) => typeof v === 'string')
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
  if (raw.backupApp !== undefined && raw.backupApp !== 'bpmf') {
    throw new Error('INVALID_PROGRESS_BACKUP');
  }
  const loaded = migrate(raw);
  // Old exports have no app marker. Reject clearly elementary-only lesson
  // identities, but preserve unknown historical IDs and ambiguous old files.
  // Do not infer a source from the filename or change the old progress schema.
  if (raw.backupApp === undefined) {
    const ids = [
      ...Object.keys(loaded.chars), ...Object.keys(loaded.quizStars),
      ...Object.keys(loaded.storyRead), ...loaded.quizMistakes.map(m => m.lessonId),
    ];
    const elementary = /^(?:(?:hanlin|kangxuan|nani)-g[1-6]-[ab]-l\d{2}|k1b?-\d{2})$/;
    const kindergarten = /^bpmf-\d+$/;
    if (ids.some(id => elementary.test(id)) && !ids.some(id => kindergarten.test(id))) {
      throw new Error('INVALID_PROGRESS_BACKUP');
    }
  }
  return { ...loaded, quizStars: Object.fromEntries(Object.entries(loaded.quizStars)
    .map(([lesson, scores]) => [lesson, scores.map(score => score ?? 0)])) };
}

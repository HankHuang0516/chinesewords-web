import { TRACE_REPS_MIN, TRACE_REPS_MAX, type ExamSession } from './review';

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
const score = (value: unknown): boolean =>
  value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100);

// Backups are untrusted JSON; never resume a malformed queue or record.
export function isExamSession(value: unknown): value is ExamSession {
  if (!record(value) || typeof value.publisher !== 'string'
    || !integer(value.grade) || value.grade < 1 || value.grade > 6
    || (value.term !== '上' && value.term !== '下')
    || (typeof value.exam !== 'string' || !['midterm', 'final', 'custom'].includes(value.exam))
    || !record(value.range) || !integer(value.range.from) || !integer(value.range.to)
    || value.range.from > value.range.to
    || (value.lessons !== undefined && (!Array.isArray(value.lessons) || !value.lessons.every(integer)))
    || !integer(value.seed) || !integer(value.round) || value.round < 1
    || !Array.isArray(value.queue) || !integer(value.cursor) || value.cursor > value.queue.length
    || !record(value.records) || typeof value.finished !== 'boolean'
    || typeof value.startedAt !== 'string' || !Number.isFinite(Date.parse(value.startedAt))) return false;
  const records = value.records;
  const stage = value.traceStage;
  // Legacy backups have no trace stage. A present stage must describe this
  // same session and a valid position before it can be restored.
  if (stage !== undefined && stage !== null) {
    const chars = Object.keys(records);
    if (!record(stage)
      || (stage.phase !== 'tracing' && stage.phase !== 'writing' && stage.phase !== 'submitted')
      || stage.scopeKey !== `${value.publisher}|${value.grade}|${value.term}|${value.exam}`
      || !Array.isArray(stage.chars) || stage.chars.length !== chars.length
      || !stage.chars.every((char, i) => char === chars[i])
      || !integer(stage.reps) || stage.reps < TRACE_REPS_MIN || stage.reps > TRACE_REPS_MAX
      || !integer(stage.index) || stage.index >= chars.length
      || !integer(stage.rep) || stage.rep >= stage.reps) return false;
  }
  return value.queue.every(char => typeof char === 'string' && Object.prototype.hasOwnProperty.call(records, char))
    && new Set(value.queue).size === value.queue.length
    && Object.entries(records).every(([char, entry]) =>
      record(entry) && entry.char === char && typeof entry.lessonId === 'string'
      && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(entry.lessonId)
      && score(entry.first) && score(entry.best) && integer(entry.rewrites)
      && typeof entry.done === 'boolean');
}

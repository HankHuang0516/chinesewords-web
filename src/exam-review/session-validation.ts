import type { ExamSession } from './review';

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
  return value.queue.every(char => typeof char === 'string' && Object.prototype.hasOwnProperty.call(records, char))
    && new Set(value.queue).size === value.queue.length
    && Object.entries(records).every(([char, entry]) =>
      record(entry) && entry.char === char && typeof entry.lessonId === 'string'
      && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(entry.lessonId)
      && score(entry.first) && score(entry.best) && integer(entry.rewrites)
      && typeof entry.done === 'boolean');
}

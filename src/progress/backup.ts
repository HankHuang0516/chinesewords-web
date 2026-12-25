import { migrate, type Progress } from './progress';
import { isExamSession, loadExamSession, type ExamSession } from '../exam-review/review';

// 看板 #1007：匯出要帶總複習成績（存獨立 key，不在 Progress 裡）。
// 沒有成績時不寫欄位（格式與舊版相同）；匯入缺欄位視為沒有成績、
// 清掉裝置上的舊成績，不會留著。
export function serializeProgress(
  progress: Progress,
  examReviewSession: ExamSession | null = loadExamSession(),
): string {
  const { examReviewSession: _stale, ...rest } = progress;
  return JSON.stringify(
    examReviewSession ? { ...rest, examReviewSession } : rest, null, 2);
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
    || !optionalValues(raw.quizStars, (v) => Array.isArray(v) && v.every(n => n === null || (count(n) && n <= 3)))
    || !optionalValues(raw.chars, (lesson) => record(lesson) && Object.values(lesson).every(c =>
      record(c) && typeof c.learnedAt === 'string' && typeof c.lastPracticedAt === 'string' && count(c.writeCount) && count(c.mistakes)))
    || (raw.quizMistakes !== undefined && (!Array.isArray(raw.quizMistakes) || !raw.quizMistakes.every(m =>
      record(m) && typeof m.lessonId === 'string' && typeof m.chose === 'string' && typeof m.at === 'string'
      && count(m.quizIndex) && count(m.itemIndex))))
    // #1007：舊備份沒有 examReviewSession 欄位照收（視為沒有成績）；
    // 有欄位就必須是 null 或形狀正確的總複習成績。
    || (raw.examReviewSession !== undefined && raw.examReviewSession !== null
      && !isExamSession(raw.examReviewSession))) {
    throw new Error('INVALID_PROGRESS_BACKUP');
  }
  // Skipping an earlier quiz can leave a sparse array; JSON represents its
  // empty slots as null. A missing score is equivalent to zero on the map.
  const loaded = migrate(raw);
  // #1007：舊備份缺 examReviewSession 欄位 = 沒有總複習成績，
  // 匯入端以 ?? null 清掉裝置上的舊成績。
  return { ...loaded, quizStars: Object.fromEntries(Object.entries(loaded.quizStars)
    .map(([lesson, scores]) => [lesson, scores.map(score => score ?? 0)])) };
}

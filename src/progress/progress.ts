import { storageKey } from '../support/qa-mode';

// 進度存 localStorage 一個 JSON，帶 version 方便之後升級。
export interface CharProgress {
  learnedAt: string;
  writeCount: number;
  mistakes: number;
  lastPracticedAt: string;
}

export interface PictureQuestionSnapshot {
  kind: 'pic-to-sym' | 'sym-to-pic';
  targetSymbol: string;
  targetWord: string;
  choseLabel: string;
}

export interface QuizMistakeInput {
  itemIndex: number;
  chose: string;
  // Store what the learner actually saw, independent of a later question order.
  pictureQuestion?: PictureQuestionSnapshot;
  // 11–20 關錯題快照（看板卡 1632）：穩定題目 ID 與教材版本，舊存檔沒有也照讀。
  questionId?: string;
  target?: string;
  contentVersion?: string;
}

export interface Progress {
  version: 1;
  // lessonId -> char -> CharProgress
  chars: Record<string, Record<string, CharProgress>>;
  // 之後 M2 用：測驗星星與錯題，先留欄位
  quizStars: Record<string, number[]>;
  quizMistakes: (QuizMistakeInput & { lessonId: string; quizIndex: number; at: string })[];
  // 故事書讀完的課：lessonId -> true
  storyRead: Record<string, boolean>;
  totalSeconds: number;
  supporterConfirmed?: boolean;
  // 11–20 已開始時間 lessonId -> ISO；舊存檔沒有此欄位視為未開始（看板卡 1632）。
  startedAt?: Record<string, string>;
  // 休息提醒上次提醒日期 YYYY-MM-DD（同日只提醒一次；舊存檔沒有此欄位）
  restRemindedOn?: string;
}

// QA progress must never read or overwrite the normal saved record.
export const PROGRESS_KEY = storageKey('bpmf-progress');

export function emptyProgress(): Progress {
  return { version: 1, chars: {}, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0 };
}

// A v1 JSON can parse successfully while individual fields are damaged.
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const entries = (value: unknown): [string, unknown][] => record(value) ? Object.entries(value) : [];
const count = (value: unknown): number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
const string = (value: unknown): string => typeof value === 'string' ? value : '';

function normalizeChars(value: unknown): Progress['chars'] {
  return Object.fromEntries(entries(value).filter(([, lesson]) => record(lesson)).map(([id, lesson]) =>
    [id, Object.fromEntries(entries(lesson).flatMap(([char, data]) => record(data) ? [[char, {
      learnedAt: string(data.learnedAt),
      writeCount: count(data.writeCount),
      mistakes: count(data.mistakes),
      lastPracticedAt: string(data.lastPracticedAt),
    }]] : []))]));
}

function normalizeStars(value: unknown): Progress['quizStars'] {
  return Object.fromEntries(entries(value).flatMap(([id, scores]) => Array.isArray(scores)
    ? [[id, scores.map(score => count(score) <= 3 ? count(score) : 0)]]
    : []));
}

function normalizeMistakes(value: unknown): Progress['quizMistakes'] {
  return Array.isArray(value) ? value.filter((entry): entry is Progress['quizMistakes'][number] =>
    record(entry) && typeof entry.lessonId === 'string' && typeof entry.chose === 'string'
    && typeof entry.at === 'string' && typeof entry.quizIndex === 'number'
    && typeof entry.itemIndex === 'number' && Number.isSafeInteger(entry.quizIndex)
    && Number.isSafeInteger(entry.itemIndex) && entry.quizIndex >= 0 && entry.itemIndex >= 0) : [];
}

export function migrate(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return emptyProgress();
  const r = raw as Partial<Progress>;
  if (r.version === 1) {
    return {
      version: 1,
      chars: normalizeChars(r.chars),
      quizStars: normalizeStars(r.quizStars),
      quizMistakes: normalizeMistakes(r.quizMistakes),
      storyRead: Object.fromEntries(entries(r.storyRead).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean')),
      totalSeconds: count(r.totalSeconds),
      ...(r.supporterConfirmed === true ? { supporterConfirmed: true } : {}),
      ...(typeof r.restRemindedOn === 'string' ? { restRemindedOn: r.restRemindedOn } : {}),
      ...(record(r.startedAt) ? { startedAt: Object.fromEntries(entries(r.startedAt)
        .filter((entry): entry is [string, string] => typeof entry[1] === 'string')) } : {}),
    };
  }
  // 未來版本在這裡升級；不認得的就從頭開始，不讓小朋友卡住
  return emptyProgress();
}

export interface ProgressSnapshot {
  // undefined means the browser refused the read; null means there is no saved progress.
  raw: string | null | undefined;
  progress: Progress;
}

export function readProgressSnapshot(fallback: Progress = emptyProgress()): ProgressSnapshot {
  let raw: string | null;
  try {
    raw = localStorage.getItem(PROGRESS_KEY);
  } catch {
    return { raw: undefined, progress: fallback };
  }
  try {
    return { raw, progress: raw === null ? emptyProgress() : migrate(JSON.parse(raw)) };
  } catch {
    return { raw, progress: fallback };
  }
}

export function loadProgress(fallback: Progress = emptyProgress()): Progress {
  return readProgressSnapshot(fallback).progress;
}

export function saveProgress(p: Progress): boolean {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    return true;
  } catch {
    // 日常練習仍可繼續；明確的家長操作需要知道寫入結果。
    return false;
  }
}

export function isLearned(p: Progress, lessonId: string, char: string): boolean {
  return Boolean(p.chars[lessonId]?.[char]?.learnedAt);
}

/** 還沒玩過：沒學過注音、沒做過測驗（答錯也算做過）、沒讀過故事。 */
export function hasNeverPlayed(p: Progress): boolean {
  return [p.chars, p.quizStars, p.storyRead, p.quizMistakes].every((saved) => Object.keys(saved).length === 0);
}

export function learnedCount(p: Progress, lessonId: string): number {
  return Object.values(p.chars[lessonId] ?? {}).filter((c) => c.learnedAt).length;
}

export function markLearned(p: Progress, lessonId: string, char: string): Progress {
  const now = new Date().toISOString();
  const lesson = { ...(p.chars[lessonId] ?? {}) };
  const prev = lesson[char];
  lesson[char] = {
    learnedAt: prev?.learnedAt || now,
    writeCount: prev?.writeCount ?? 0,
    mistakes: prev?.mistakes ?? 0,
    lastPracticedAt: now,
  };
  return { ...p, chars: { ...p.chars, [lessonId]: lesson } };
}

export function recordWriting(
  p: Progress,
  lessonId: string,
  char: string,
  mistakes: number,
): Progress {
  const now = new Date().toISOString();
  const lesson = { ...(p.chars[lessonId] ?? {}) };
  const prev = lesson[char];
  lesson[char] = {
    learnedAt: prev?.learnedAt ?? '',
    writeCount: (prev?.writeCount ?? 0) + 1,
    mistakes: (prev?.mistakes ?? 0) + mistakes,
    lastPracticedAt: now,
  };
  return { ...p, chars: { ...p.chars, [lessonId]: lesson } };
}

/** 測驗剩幾顆心換幾顆星：5 顆 3 星、3～4 顆 2 星、1～2 顆 1 星，心用完不給星。 */
export function starsForHearts(heartsLeft: number): number {
  if (heartsLeft <= 0) return 0;
  if (heartsLeft >= 5) return 3;
  if (heartsLeft >= 3) return 2;
  return 1;
}

export function quizStarsOf(p: Progress, lessonId: string, quizIndex: number): number {
  return p.quizStars[lessonId]?.[quizIndex] ?? 0;
}

/** 記一次測驗結果：星星取歷次最好，錯題追加（家長頁看得到選了什麼）。 */
export function recordQuiz(
  p: Progress,
  lessonId: string,
  quizIndex: number,
  stars: number,
  mistakes: QuizMistakeInput[],
): Progress {
  const now = new Date().toISOString();
  const prev = [...(p.quizStars[lessonId] ?? [])];
  prev[quizIndex] = Math.max(prev[quizIndex] ?? 0, stars);
  return {
    ...p,
    quizStars: stars > 0 ? { ...p.quizStars, [lessonId]: prev } : p.quizStars,
    quizMistakes: [
      ...p.quizMistakes,
      ...mistakes.map((m) => ({ ...m, lessonId, quizIndex, at: now })),
    ],
  };
}

export function markStoryRead(p: Progress, lessonId: string): Progress {
  if (p.storyRead[lessonId]) return p;
  return { ...p, storyRead: { ...p.storyRead, [lessonId]: true } };
}

export function addSeconds(p: Progress, seconds: number): Progress {
  if (seconds <= 0) return p;
  return { ...p, totalSeconds: p.totalSeconds + seconds };
}

/** 開始一關就保存（40 星不中途鎖已開始的關）；已開始不覆寫第一次時間。 */
export function markStarted(p: Progress, lessonId: string): Progress {
  if (p.startedAt?.[lessonId]) return p;
  return { ...p, startedAt: { ...p.startedAt, [lessonId]: new Date().toISOString() } };
}
export function hasStarted(p: Progress, lessonId: string): boolean {
  return Boolean(p.startedAt?.[lessonId] || p.quizStars[lessonId]?.some((n) => n > 0)
    || learnedCount(p, lessonId) > 0);
}

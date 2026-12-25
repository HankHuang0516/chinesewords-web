import type { LessonIndex, LessonIndexEntry } from '../data/types';
import { storageKey } from '../support/qa-mode';

// 看板 #952（Hank #445／#415／#416／#421，規格照 #908）：
// 期中／期末考總複習——範圍內字全部白紙你念我寫一輪，
// >=80 噴彩帶、60-79 算過、<60 下一輪只重寫未過直到全部寫完。

export type ExamKind = 'midterm' | 'final';
/** 看板 #986：家長客製化自己挑課，與期中／期末特定選項並存。 */
export type ExamMode = ExamKind | 'custom';
export type Term = '上' | '下';

export interface ExamRange { from: number; to: number }

/** 家長設定：key = `${publisher}|${grade}|${term}|${exam}`，另含六下第九課勾選。 */
export interface ExamSettings {
  ranges: Record<string, ExamRange>;
  grade6Lesson9: boolean;
  /** #986 家長客製化勾選：key = `${publisher}|${grade}|${term}`，值為課次陣列。 */
  customLessons?: Record<string, number[]>;
}

export function customKey(publisher: string, grade: number, term: Term): string {
  return `${publisher}|${grade}|${term}`;
}

export const EXAM_SETTINGS_KEY = 'chinesewords-exam-review-settings';
export const EXAM_SESSION_KEY = 'chinesewords-exam-review-session';

/**
 * 預設範圍（#908 統計）：一年級無期中考（回 null）、一上期末考整冊
 * （含首課＝第 0 課；每版課數不同，顯示和收字都用 fitRange 夾到實際的課）；
 * 二到五與六上期中 1-6／期末 7-12；六下期中 1-5／期末 6-8（第九課家長勾選）。
 */
export function defaultRange(grade: number, term: Term, exam: ExamKind): ExamRange | null {
  if (grade === 1 && term === '上' && exam === 'midterm') return null;
  if (grade === 6 && term === '下') {
    return exam === 'midterm' ? { from: 1, to: 5 } : { from: 6, to: 8 };
  }
  if (grade === 1 && term === '上') return { from: 0, to: 12 };
  return exam === 'midterm' ? { from: 1, to: 6 } : { from: 7, to: 12 };
}

export function rangeKey(publisher: string, grade: number, term: Term, exam: ExamKind): string {
  return `${publisher}|${grade}|${term}|${exam}`;
}

export function effectiveRange(
  settings: ExamSettings, publisher: string, grade: number, term: Term, exam: ExamKind,
): ExamRange | null {
  const base = defaultRange(grade, term, exam);
  if (!base) return null;
  const custom = settings.ranges[rangeKey(publisher, grade, term, exam)];
  const range = custom ?? base;
  // 六下期末第九課：家長勾選才納入（預設不考）。
  if (grade === 6 && term === '下' && exam === 'final' && !custom) {
    return { from: range.from, to: settings.grade6Lesson9 ? 9 : range.to };
  }
  return range;
}

/** 這一冊（版本＋年級＋學期）的課，照課次排。首頁、家長頁、總複習的課數和字數都從這裡算。 */
export function bookLessons(
  index: LessonIndex, publisher: string, grade: number, term: Term,
): LessonIndexEntry[] {
  return (index.grades.find((g) => g.grade === grade)?.terms ?? [])
    .filter((t) => t.term === term)
    .flatMap((t) => t.lessons)
    .filter((l) => (l.publisher ?? 'kangxuan') === publisher)
    .sort((a, b) => a.lesson - b.lesson);
}

/** 這一冊要學的字數，重複出現的字只算一次。 */
export function bookCharCount(
  index: LessonIndex, publisher: string, grade: number, term: Term,
): number {
  return new Set(bookLessons(index, publisher, grade, term).flatMap((l) => [...l.chars])).size;
}

/** 把設定的範圍夾到這一冊真的有的課；這一段沒有課就回 null。 */
export function fitRange(
  index: LessonIndex, publisher: string, grade: number, term: Term, range: ExamRange,
): ExamRange | null {
  const inside = bookLessons(index, publisher, grade, term)
    .filter((l) => l.ready && l.file && l.lesson >= range.from && l.lesson <= range.to);
  return inside.length ? { from: inside[0].lesson, to: inside[inside.length - 1].lesson } : null;
}

export const lessonLabel = (n: number): string => (n === 0 ? '首課' : `第${n}課`);
export const rangeLabel = ({ from, to }: ExamRange): string => (
  from === to ? lessonLabel(from) : from === 0 ? `首課～第${to}課` : `第${from}–${to}課`);

/** 挑的課寫短一點：連著的課合成一段，例如「第1–3課、第7課」。 */
export function lessonsLabel(lessons: number[]): string {
  const runs: ExamRange[] = [];
  for (const n of [...lessons].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1];
    if (last && n === last.to + 1) last.to = n;
    else runs.push({ from: n, to: n });
  }
  return runs.map(rangeLabel).join('、');
}

export interface ReviewChar { char: string; lessonId: string; lesson: number }

export interface CollectedScope {
  chars: ReviewChar[];
  lessonIds: string[];
  /** 範圍內有課但資料未 ready（康軒缺冊等）：顯示「這版還沒有」、不可進空關卡。 */
  preparing: boolean;
}

/** 依版本／年級／學期／課次範圍收集生字（去重，保留首次出現的課）。 */
export function collectScope(
  index: LessonIndex, publisher: string, grade: number, term: Term, range: ExamRange,
): CollectedScope {
  const lessons = bookLessons(index, publisher, grade, term)
    .filter((l) => l.lesson >= range.from && l.lesson <= range.to);
  const ready = lessons.filter((l) => l.ready && l.file);
  const seen = new Set<string>();
  const chars: ReviewChar[] = [];
  for (const l of ready) {
    for (const char of l.chars) {
      if (seen.has(char)) continue;
      seen.add(char);
      chars.push({ char, lessonId: l.id, lesson: l.lesson });
    }
  }
  return {
    chars,
    lessonIds: ready.map((l) => l.id),
    preparing: chars.length === 0,
  };
}

export interface PickableLesson {
  lesson: number; title: string; charCount: number; ready: boolean;
}

/** #986 該版本／年級／學期可挑的全部課次（含首課 lesson 0），照課次排序。 */
export function pickableLessons(
  index: LessonIndex, publisher: string, grade: number, term: Term,
): PickableLesson[] {
  return bookLessons(index, publisher, grade, term)
    .map((l) => ({
      lesson: l.lesson, title: l.title,
      charCount: new Set(l.chars).size, ready: Boolean(l.ready && l.file),
    }));
}

/** #986 只收集勾選課次的生字（可不連續、可跨單元），去重保留首次出現的課。 */
export function collectCustomScope(
  index: LessonIndex, publisher: string, grade: number, term: Term, picked: number[],
): CollectedScope {
  if (picked.length === 0) return { chars: [], lessonIds: [], preparing: false };
  const wanted = new Set(picked);
  const lessons = bookLessons(index, publisher, grade, term)
    .filter((l) => wanted.has(l.lesson) && l.ready && l.file);
  const seen = new Set<string>();
  const chars: ReviewChar[] = [];
  for (const l of lessons) {
    for (const char of l.chars) {
      if (seen.has(char)) continue;
      seen.add(char);
      chars.push({ char, lessonId: l.id, lesson: l.lesson });
    }
  }
  return { chars, lessonIds: lessons.map((l) => l.id), preparing: chars.length === 0 };
}

/** 門檻（Hank #421 定案）：>=80 噴彩帶、60-79 算過、<60 重寫。 */
export type ScoreBand = 'confetti' | 'pass' | 'rewrite';
export function scoreBand(score: number): ScoreBand {
  if (score >= 80) return 'confetti';
  if (score >= 60) return 'pass';
  return 'rewrite';
}

/** 固定種子洗牌（續寫不重排）；去重後不會相鄰重複。 */
export function shuffled<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let s = seed >>> 0 || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface CharRecord {
  char: string;
  lessonId: string;
  first: number | null;
  best: number | null;
  rewrites: number;
  done: boolean;
}

export interface ExamSession {
  publisher: string;
  grade: number;
  term: Term;
  exam: ExamMode;
  range: ExamRange;
  /** #986 客製化勾選的課次（exam==='custom' 時有值，成績單顯示用）。 */
  lessons?: number[];
  seed: number;
  round: number;
  /** 本輪佇列（字序），cursor 為目前位置。 */
  queue: string[];
  cursor: number;
  records: Record<string, CharRecord>;
  finished: boolean;
  startedAt: string;
}

export function createSession(
  publisher: string, grade: number, term: Term, exam: ExamMode,
  range: ExamRange, chars: ReviewChar[], seed = Date.now(), lessons?: number[],
): ExamSession {
  const records: Record<string, CharRecord> = {};
  for (const c of chars) {
    records[c.char] = { char: c.char, lessonId: c.lessonId, first: null, best: null, rewrites: 0, done: false };
  }
  return {
    publisher, grade, term, exam, range, lessons, seed, round: 1,
    queue: shuffled(chars.map((c) => c.char), seed),
    cursor: 0, records, finished: chars.length === 0,
    startedAt: new Date().toISOString(),
  };
}

export interface RoundSummary {
  round: number;
  total: number;
  confetti: number;
  pass: number;
  rewrite: string[];
  average: number;
}

/** 記一字分數並前進；本輪寫完回傳結算（下一輪佇列只含未過字）。 */
export function applyScore(session: ExamSession, char: string, score: number): ExamSession {
  const rec = session.records[char];
  if (!rec) return session;
  const next: ExamSession = {
    ...session,
    records: {
      ...session.records,
      [char]: {
        ...rec,
        first: rec.first ?? score,
        best: Math.max(rec.best ?? 0, score),
        rewrites: rec.first === null ? rec.rewrites : rec.rewrites + 1,
        done: score >= 60,
      },
    },
    cursor: session.cursor + 1,
  };
  return next;
}

export function roundSummary(session: ExamSession): RoundSummary {
  const recs = Object.values(session.records);
  const scored = recs.filter((r) => r.best !== null);
  return {
    round: session.round,
    total: recs.length,
    confetti: recs.filter((r) => (r.best ?? 0) >= 80).length,
    pass: recs.filter((r) => (r.best ?? 0) >= 60 && (r.best ?? 0) < 80).length,
    rewrite: recs.filter((r) => !r.done).map((r) => r.char),
    average: scored.length
      ? Math.round(scored.reduce((n, r) => n + (r.best ?? 0), 0) / scored.length)
      : 0,
  };
}

/** 開下一輪：只重寫未過的字，直到全部寫完才 finished。 */
export function nextRound(session: ExamSession): ExamSession {
  const pending = Object.values(session.records).filter((r) => !r.done).map((r) => r.char);
  if (pending.length === 0) return { ...session, finished: true, queue: [], cursor: 0 };
  const queue = shuffled(pending, session.seed + session.round * 7919);
  // 避免與上一輪最後一字相同開頭（佇列多於一字時）。
  const last = session.queue[session.queue.length - 1];
  if (queue.length > 1 && queue[0] === last) [queue[0], queue[1]] = [queue[1], queue[0]];
  return { ...session, round: session.round + 1, queue, cursor: 0 };
}

export function loadExamSettings(): ExamSettings {
  try {
    const raw = localStorage.getItem(storageKey(EXAM_SETTINGS_KEY));
    if (raw) {
      const j = JSON.parse(raw) as Partial<ExamSettings>;
      return { ranges: j.ranges ?? {}, grade6Lesson9: Boolean(j.grade6Lesson9), customLessons: j.customLessons ?? {} };
    }
  } catch { /* 存不到用預設 */ }
  return { ranges: {}, grade6Lesson9: false };
}

export function saveExamSettings(settings: ExamSettings): void {
  try { localStorage.setItem(storageKey(EXAM_SETTINGS_KEY), JSON.stringify(settings)); } catch { /* 略 */ }
}

/** 看板 #1007：備份檔裡的總複習成績形狀檢查（匯入用，壞形狀不收）。 */
export function isExamSession(value: unknown): value is ExamSession {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const s = value as Partial<ExamSession>;
  const score = (n: unknown) => n === null
    || (typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100);
  return typeof s.publisher === 'string'
    && Number.isSafeInteger(s.grade) && (s.grade as number) >= 1 && (s.grade as number) <= 6
    && (s.term === '上' || s.term === '下')
    && (s.exam === 'midterm' || s.exam === 'final' || s.exam === 'custom')
    && Boolean(s.range) && Number.isSafeInteger(s.range?.from) && Number.isSafeInteger(s.range?.to)
    && (s.lessons === undefined
      || (Array.isArray(s.lessons) && s.lessons.every((n) => Number.isSafeInteger(n))))
    && typeof s.seed === 'number' && Number.isFinite(s.seed)
    && Number.isSafeInteger(s.round) && (s.round as number) >= 1
    && Array.isArray(s.queue) && s.queue.every((c) => typeof c === 'string')
    && Number.isSafeInteger(s.cursor) && (s.cursor as number) >= 0
    && Boolean(s.records) && typeof s.records === 'object' && !Array.isArray(s.records)
    && Object.values(s.records as Record<string, unknown>).every((r) => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) return false;
      const rec = r as Partial<CharRecord>;
      return typeof rec.char === 'string' && typeof rec.lessonId === 'string'
        && score(rec.first) && score(rec.best)
        && Number.isSafeInteger(rec.rewrites) && (rec.rewrites as number) >= 0
        && typeof rec.done === 'boolean';
    })
    && typeof s.finished === 'boolean'
    && typeof s.startedAt === 'string';
}

export function loadExamSession(): ExamSession | null {
  try {
    const raw = localStorage.getItem(storageKey(EXAM_SESSION_KEY));
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      return isExamSession(parsed) ? parsed : null;
    }
  } catch { /* 壞檔當沒有 */ }
  return null;
}

export function saveExamSession(session: ExamSession | null): void {
  try {
    if (session) localStorage.setItem(storageKey(EXAM_SESSION_KEY), JSON.stringify(session));
    else localStorage.removeItem(storageKey(EXAM_SESSION_KEY));
  } catch { /* 略 */ }
}

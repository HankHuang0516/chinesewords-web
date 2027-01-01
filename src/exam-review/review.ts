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
  /** #999 注音提示開關（預設關，家長開了白紙上方才顯示注音）。 */
  zhuyinHint?: boolean;
  /** #999 挑要寫的字：key 同 customLessons，值為家長取消打勾的字（保留取消）。 */
  customExcludedChars?: Record<string, string[]>;
  /** 看板卡 1443 先描寫再開始（Hank 選 A：預設關，想描再打開）。 */
  traceFirst?: boolean;
  /** 看板卡 1443 每字先描寫幾遍（預設 2，可改 1–5，記住設定）。 */
  traceReps?: number;
  /** 看板卡 1443 描寫進度：中途離開記住描到第幾個字，回來接著描。 */
  traceProgress?: TraceProgress | null;
  /** 看板卡 1540 抽考字數：用戶自己填，預設 30，記住上次填的值。 */
  drawCount?: number;
}

export const DRAW_COUNT_DEFAULT = 30;

/** 空白／0／負數／非數字／小於 1 的小數一律改回預設 30，不擋孩子開始、也不抽 0 字。 */
export function normalizeDrawCountInput(raw: unknown): number {
  const v = typeof raw === 'string' ? Number(raw.trim()) : raw;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 1) return DRAW_COUNT_DEFAULT;
  return Math.floor(v);
}

/** 實際抽考字數：填的數字收斂到範圍總字數，範圍不到填值就考全部、不湊數。 */
export function effectiveDrawCount(raw: unknown, total: number): number {
  if (total <= 0) return 0;
  return Math.min(normalizeDrawCountInput(raw), total);
}

/** 看板卡 1443 描寫進度，綁定本次字單、順序與遍數；改範圍或設定就不續跑。 */
export interface TraceProgress {
  /** 範圍身分：版本|年級|學期|考試種類。 */
  scopeKey: string;
  /** 這次字單（順序即描寫順序）。 */
  chars: string[];
  /** 每字遍數。 */
  reps: number;
  /** 描到第幾個字（0 起算，下一個要描的）。 */
  index: number;
  /** 目前這個字描到第幾遍（0 起算，下一個要描的）。 */
  rep: number;
}

export const TRACE_REPS_DEFAULT = 2;
export const TRACE_REPS_MIN = 1;
export const TRACE_REPS_MAX = 5;

export function clampTraceReps(n: unknown): number {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : TRACE_REPS_DEFAULT;
  return Math.max(TRACE_REPS_MIN, Math.min(TRACE_REPS_MAX, v));
}

export function traceScopeKey(publisher: string, grade: number, term: Term, exam: ExamMode): string {
  return `${publisher}|${grade}|${term}|${exam}`;
}

/** 進度還能不能接著描：同範圍、同字單同順序、同遍數，且位置在範圍內。 */
export function traceProgressMatches(
  progress: TraceProgress | null | undefined,
  scopeKey: string, chars: string[], reps: number,
): progress is TraceProgress {
  if (!progress || progress.scopeKey !== scopeKey || progress.reps !== reps) return false;
  if (progress.chars.length !== chars.length || progress.chars.some((c, i) => c !== chars[i])) return false;
  return progress.index >= 0 && progress.index < chars.length
    && progress.rep >= 0 && progress.rep < reps;
}

/**
 * 看板卡 1567：抽考時返回選範圍再開始，同範圍/遍數/抽考字數且保存字單
 * 全在目前範圍內，就沿用保存字單接著描、不重抽；改設定回 null 重頭。
 */
export function resumableTraceProgress(
  settings: ExamSettings, scopeKey: string, scopeChars: string[], rawDrawCount: unknown,
): TraceProgress | null {
  const saved = settings.traceProgress;
  if (!settings.traceFirst || !saved) return null;
  if (saved.chars.length !== effectiveDrawCount(rawDrawCount, scopeChars.length)) return null;
  const inScope = new Set(scopeChars);
  if (saved.chars.some((c) => !inScope.has(c))) return null;
  return traceProgressMatches(saved, scopeKey, saved.chars, clampTraceReps(settings.traceReps)) ? saved : null;
}

/** 描完一遍後的下一步；全部描完回 null。 */
export function advanceTrace(progress: TraceProgress): TraceProgress | null {
  if (progress.rep + 1 < progress.reps) return { ...progress, rep: progress.rep + 1 };
  if (progress.index + 1 < progress.chars.length) return { ...progress, index: progress.index + 1, rep: 0 };
  return null;
}

export type TracePhase = 'tracing' | 'writing' | 'submitted';
/** 看板卡 1443 狀態機：階段+字單順序遍數存同一考試 session，所有續跑入口只讀階段。 */
export interface TraceStage extends TraceProgress { phase: TracePhase }
export function traceStageOnStart(settings: ExamSettings, stage: TraceStage | null | undefined,
  scopeKey: string, chars: string[], legacyWritingStarted = false): TraceStage {
  const reps = clampTraceReps(settings.traceReps);
  const fresh = (phase: TracePhase): TraceStage => ({ phase, scopeKey, chars, reps, index: 0, rep: 0 });
  if (!settings.traceFirst || chars.length === 0) return fresh('writing');
  if (!stage) { // 舊存檔遷移一次：已開始默寫不描，舊描寫進度同字單同遍數才接
    if (legacyWritingStarted) return fresh('submitted');
    return traceProgressMatches(settings.traceProgress, scopeKey, chars, reps)
      ? { ...settings.traceProgress, phase: 'tracing' } : fresh('tracing');
  }
  if (stage.phase !== 'tracing') return stage; // 默寫中/已交卷永不重描
  return traceProgressMatches(stage, scopeKey, chars, reps) ? stage : fresh('tracing'); // 改範圍/遍數從頭
}
/** 描完轉場：階段先存成功才清進度/進默寫；存失敗不 commit，停留提示。 */
export function applyTraceFinish(save: () => boolean, commit: () => void): boolean {
  if (!save()) return false;
  commit();
  return true;
}
export function traceBeforeWriting(settings: ExamSettings, scopeKey: string, chars: string[], writingStarted: boolean, traceDone = false): TraceProgress | null {
  const stage = traceStageOnStart(settings, traceDone ? { phase: 'writing', scopeKey, chars, reps: clampTraceReps(settings.traceReps), index: 0, rep: 0 } : null, scopeKey, chars, writingStarted);
  return stage.phase === 'tracing' ? stage : null;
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

/**
 * 及格線（#999 Hank 2026-12-25）：每一輪降 5 分——第 1 輪 60、第 2 輪 55、
 * 第 3 輪 50，依此往下降、最低留在 0 分以上；80 分噴彩帶不變。
 */
export function passThreshold(round: number): number {
  return Math.max(5, 60 - 5 * (Math.max(1, round) - 1));
}

export type ScoreBand = 'confetti' | 'pass' | 'rewrite';
export function scoreBand(score: number, round = 1): ScoreBand {
  if (score >= 80) return 'confetti';
  if (score >= passThreshold(round)) return 'pass';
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

/** 看板卡 1540：從範圍不重複隨機抽 N 字（N 收斂到總字數）；重新開始一場才重抽。 */
export function drawChars(chars: ReviewChar[], rawCount: unknown, seed = Date.now()): ReviewChar[] {
  const n = effectiveDrawCount(rawCount, chars.length);
  return shuffled(chars, seed).slice(0, n);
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
  /** #999 這場有沒有開注音提示（開始時照家長設定）。 */
  zhuyinHint?: boolean;
  /** 看板卡 1443 狀態機階段（描寫中/默寫中/已交卷+字單順序遍數）。 */
  traceStage?: TraceStage | null;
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
  range: ExamRange, chars: ReviewChar[], seed = Date.now(), lessons?: number[], zhuyinHint = false,
): ExamSession {
  const records: Record<string, CharRecord> = {};
  for (const c of chars) {
    records[c.char] = { char: c.char, lessonId: c.lessonId, first: null, best: null, rewrites: 0, done: false };
  }
  return {
    publisher, grade, term, exam, range, lessons, zhuyinHint, seed, round: 1,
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
        done: score >= passThreshold(session.round),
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
    pass: recs.filter((r) => (r.best ?? 0) >= passThreshold(session.round) && (r.best ?? 0) < 80).length,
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

export function examSettingsStorageKey(): string {
  return storageKey(EXAM_SETTINGS_KEY);
}

/** Read failures are different from a genuinely missing settings record. */
export function readExamSettingsSnapshot(): ExamSettings | null {
  try {
    const raw = localStorage.getItem(examSettingsStorageKey());
    if (raw === null) return { ranges: {}, grade6Lesson9: false, drawCount: DRAW_COUNT_DEFAULT };
    const j = JSON.parse(raw) as Partial<ExamSettings>;
    if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
    return { ...j, ranges: j.ranges ?? {}, grade6Lesson9: Boolean(j.grade6Lesson9), customLessons: j.customLessons ?? {}, zhuyinHint: Boolean(j.zhuyinHint), customExcludedChars: j.customExcludedChars ?? {}, traceFirst: Boolean(j.traceFirst), traceReps: clampTraceReps(j.traceReps), traceProgress: j.traceProgress ?? null, drawCount: normalizeDrawCountInput(j.drawCount) };
  } catch { return null; }
}

export function loadExamSettings(): ExamSettings {
  return readExamSettingsSnapshot() ?? { ranges: {}, grade6Lesson9: false };
}

/** Merge only the user's current edit into the latest readable record. */
export function updateExamSettings(edit: (latest: ExamSettings) => ExamSettings): ExamSettings | null {
  const latest = readExamSettingsSnapshot();
  if (!latest) return null;
  try {
    const next = edit(latest);
    localStorage.setItem(examSettingsStorageKey(), JSON.stringify(next));
    return next;
  } catch { return null; }
}

export function saveExamSettings(settings: ExamSettings): void {
  try { localStorage.setItem(storageKey(EXAM_SETTINGS_KEY), JSON.stringify(settings)); } catch { /* 略 */ }
}

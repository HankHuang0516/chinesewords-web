import { storageKey } from '../support/qa-mode';
import type { ExamSession } from '../exam-review/review';
import { isExamSession } from '../exam-review/session-validation';

// 進度存 localStorage 一個 JSON，帶 version 方便之後升級。
export interface CharProgress {
  learnedAt: string;
  writeCount: number;
  mistakes: number;
  lastPracticedAt: string;
}

/** 白紙默寫重現佇列（#100）：pending 表示該字還要再默寫一次。 */
export interface DictationEntry {
  pending: boolean;
  attempts: number;
  lastScore: number;
  updatedAt: string;
}

export interface Progress {
  version: 1;
  // lessonId -> char -> CharProgress
  chars: Record<string, Record<string, CharProgress>>;
  // lessonId -> char -> DictationEntry（舊存檔沒有這欄，migrate 給 {}）
  dictation: Record<string, Record<string, DictationEntry>>;
  // 之後 M2 用：測驗星星與錯題，先留欄位
  quizStars: Record<string, number[]>;
  // item 是題目內容的識別（quizItemKey）；看板 #963 之前的存檔沒有這欄
  quizMistakes: { lessonId: string; quizIndex: number; itemIndex: number; item?: string; chose: string; at: string }[];
  // 故事書讀完的課：lessonId -> true
  storyRead: Record<string, boolean>;
  totalSeconds: number;
  supporterConfirmed?: boolean;
  // Undefined is a pre-migration save; null is an explicit cleared exam.
  examSession?: ExamSession | null;
  // 首次手勢引導看過的關卡（看板 #179）：guideKey -> true；清除進度即重設
  guidesSeen: Record<string, boolean>;
}

// QA 版（?qa=1）用 -qa 後綴 key 與正式存檔隔離；正式模式 key 與舊版逐字相同。
const KEY = storageKey('chinesewords-progress');
const LEGACY_EXAM_KEY = storageKey('chinesewords-exam-review-session');

export function emptyProgress(): Progress {
  return {
    version: 1,
    chars: {},
    dictation: {},
    quizStars: {},
    quizMistakes: [],
    storyRead: {},
    totalSeconds: 0,
    guidesSeen: {},
  };
}

function migrateDictation(raw: unknown): Record<string, Record<string, DictationEntry>> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, Record<string, DictationEntry>> = {};
  for (const [lessonId, chars] of Object.entries(raw as Record<string, unknown>)) {
    if (!chars || typeof chars !== 'object') continue;
    const lesson: Record<string, DictationEntry> = {};
    for (const [char, entry] of Object.entries(chars as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Partial<DictationEntry>;
      lesson[char] = {
        pending: e.pending === true,
        attempts: Number.isFinite(e.attempts) ? Math.max(0, Math.floor(e.attempts!)) : 0,
        lastScore: Number.isFinite(e.lastScore) ? Math.min(100, Math.max(0, e.lastScore!)) : 0,
        updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : '',
      };
    }
    if (Object.keys(lesson).length > 0) out[lessonId] = lesson;
  }
  return out;
}

function isRecord(raw: unknown): raw is Record<string, unknown> {
  return Boolean(raw) && typeof raw === 'object' && !Array.isArray(raw);
}

function nonNegInt(raw: unknown): number {
  return Number.isFinite(raw) ? Math.max(0, Math.floor(raw as number)) : 0;
}

// 看板 #222：壞形狀存檔逐欄正規化，不讓首頁閃退（比照 migrateDictation）。
function migrateChars(raw: unknown): Progress['chars'] {
  if (!isRecord(raw)) return {};
  const out: Progress['chars'] = {};
  for (const [lessonId, chars] of Object.entries(raw)) {
    if (!isRecord(chars)) continue;
    const lesson: Record<string, CharProgress> = {};
    for (const [char, entry] of Object.entries(chars)) {
      if (!isRecord(entry)) continue;
      lesson[char] = {
        learnedAt: typeof entry.learnedAt === 'string' ? entry.learnedAt : '',
        writeCount: nonNegInt(entry.writeCount),
        mistakes: nonNegInt(entry.mistakes),
        lastPracticedAt: typeof entry.lastPracticedAt === 'string' ? entry.lastPracticedAt : '',
      };
    }
    if (Object.keys(lesson).length > 0) out[lessonId] = lesson;
  }
  return out;
}

function migrateQuizStars(raw: unknown): Progress['quizStars'] {
  if (!isRecord(raw)) return {};
  const out: Progress['quizStars'] = {};
  for (const [lessonId, stars] of Object.entries(raw)) {
    if (!Array.isArray(stars)) continue;
    out[lessonId] = stars.map((n) => (Number.isSafeInteger(n) && (n as number) >= 0 && (n as number) <= 3 ? n as number : 0));
  }
  return out;
}

function migrateQuizMistakes(raw: unknown): Progress['quizMistakes'] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((m): m is Progress['quizMistakes'][number] =>
    isRecord(m) && typeof m.lessonId === 'string' && Number.isFinite(m.quizIndex)
    && Number.isFinite(m.itemIndex) && (m.item === undefined || typeof m.item === 'string') && typeof m.chose === 'string' && typeof m.at === 'string');
}

function migrateTrueMap(raw: unknown): Record<string, boolean> {
  if (!isRecord(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([, v]) => v === true)) as Record<string, boolean>;
}

export function migrate(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return emptyProgress();
  const r = raw as Partial<Progress>;
  if (r.version === 1) {
    return {
      version: 1,
      chars: migrateChars(r.chars),
      dictation: migrateDictation(r.dictation),
      quizStars: migrateQuizStars(r.quizStars),
      quizMistakes: migrateQuizMistakes(r.quizMistakes),
      storyRead: migrateTrueMap(r.storyRead),
      totalSeconds: Number.isFinite(r.totalSeconds) ? Math.max(0, r.totalSeconds!) : 0,
      guidesSeen: migrateTrueMap(r.guidesSeen),
      ...(r.supporterConfirmed === true ? { supporterConfirmed: true } : {}),
      ...(r.examSession !== undefined ? { examSession: isExamSession(r.examSession) ? r.examSession : null } : {}),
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
    raw = localStorage.getItem(KEY);
  } catch {
    return { raw: undefined, progress: fallback };
  }
  try {
    // #599：已移除 key 表示已清除；不可回舊 fallback 讓舊進度復活。
    const progress = raw === null ? emptyProgress() : migrate(JSON.parse(raw));
    // Older installs saved the exam separately. Import it only until the
    // first successful single-envelope save, including explicit null.
    if (progress.examSession === undefined) {
      try {
        const legacy = localStorage.getItem(LEGACY_EXAM_KEY);
        if (legacy) {
          const session: unknown = JSON.parse(legacy);
          if (isExamSession(session)) progress.examSession = session;
        }
      } catch { /* a bad/unreadable legacy exam must not hide normal progress */ }
    }
    return { raw, progress };
  } catch {
    return { raw, progress: fallback };
  }
}

export function loadProgress(fallback: Progress = emptyProgress()): Progress {
  return readProgressSnapshot(fallback).progress;
}

export function saveProgress(p: Progress): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    // Only retire the old key after the atomic envelope write succeeds.
    // If removal is refused, the explicit field still overrides that key.
    if (p.examSession !== undefined) {
      try { localStorage.removeItem(LEGACY_EXAM_KEY); } catch { /* authoritative envelope already stored */ }
    }
    return true;
  } catch {
    // 一般練習可保留記憶體狀態，明確的匯入則需確認寫入。
    return false;
  }
}

export function isLearned(p: Progress, lessonId: string, char: string): boolean {
  return Boolean(p.chars[lessonId]?.[char]?.learnedAt);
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

export function lessonQuizStarTotal(p: Progress, lessonId: string): number {
  return (p.quizStars[lessonId] ?? []).reduce((sum, n) => sum + (Number.isFinite(n) && n > 0 ? n : 0), 0);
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
  mistakes: { itemIndex: number; item?: string; chose: string }[],
): Progress {
  const now = new Date().toISOString();
  const prev = [...(p.quizStars[lessonId] ?? [])];
  prev[quizIndex] = Math.max(prev[quizIndex] ?? 0, stars);
  return {
    ...p,
    quizStars: stars > 0 ? { ...p.quizStars, [lessonId]: prev } : p.quizStars,
    quizMistakes: [
      ...p.quizMistakes,
      ...mistakes.map((m) => ({ lessonId, quizIndex, itemIndex: m.itemIndex, ...(m.item === undefined ? {} : { item: m.item }), chose: m.chose, at: now })),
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

/**
 * 記一次白紙默寫結果（#100）。pending=true 表示 <60 分、隔一關要重現；
 * 同一字只有一筆（key 是字），不會重複排入。不扣星、不影響 learned。
 */
export function recordDictation(
  p: Progress,
  lessonId: string,
  char: string,
  score: number,
  pending: boolean,
): Progress {
  const lesson = { ...(p.dictation?.[lessonId] ?? {}) };
  const prev = lesson[char];
  lesson[char] = {
    pending,
    attempts: (prev?.attempts ?? 0) + 1,
    lastScore: Math.min(100, Math.max(0, Math.round(score))),
    updatedAt: new Date().toISOString(),
  };
  return { ...p, dictation: { ...(p.dictation ?? {}), [lessonId]: lesson } };
}

export function dictationPending(p: Progress, lessonId: string, char: string): boolean {
  return p.dictation?.[lessonId]?.[char]?.pending === true;
}

/** 首次手勢引導：看過就記住，同關第二次不再自動顯示（看板 #179）。 */
export function markGuideSeen(p: Progress, guideKey: string): Progress {
  if (p.guidesSeen[guideKey]) return p;
  return { ...p, guidesSeen: { ...p.guidesSeen, [guideKey]: true } };
}

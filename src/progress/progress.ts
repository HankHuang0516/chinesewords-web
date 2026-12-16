import { storageKey } from '../support/qa-mode';

// 進度存 localStorage 一個 JSON，帶 version 方便之後升級。
export interface CharProgress {
  learnedAt: string;
  writeCount: number;
  mistakes: number;
  lastPracticedAt: string;
}

export interface Progress {
  version: 1;
  // lessonId -> char -> CharProgress
  chars: Record<string, Record<string, CharProgress>>;
  // 之後 M2 用：測驗星星與錯題，先留欄位
  quizStars: Record<string, number[]>;
  quizMistakes: { lessonId: string; quizIndex: number; itemIndex: number; chose: string; at: string }[];
  // 故事書讀完的課：lessonId -> true
  storyRead: Record<string, boolean>;
  totalSeconds: number;
  supporterConfirmed?: boolean;
}

// QA 版（?qa=1）用 -qa 後綴 key 與正式存檔隔離；正式模式 key 與舊版逐字相同。
const KEY = storageKey('chinesewords-progress');

export function emptyProgress(): Progress {
  return { version: 1, chars: {}, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0 };
}

export function migrate(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return emptyProgress();
  const r = raw as Partial<Progress>;
  if (r.version === 1) {
    return {
      version: 1,
      chars: r.chars ?? {},
      quizStars: r.quizStars ?? {},
      quizMistakes: r.quizMistakes ?? [],
      storyRead: r.storyRead ?? {},
      totalSeconds: r.totalSeconds ?? 0,
      ...(r.supporterConfirmed === true ? { supporterConfirmed: true } : {}),
    };
  }
  // 未來版本在這裡升級；不認得的就從頭開始，不讓小朋友卡住
  return emptyProgress();
}

export function loadProgress(): Progress {
  try {
    const s = localStorage.getItem(KEY);
    return migrate(s ? JSON.parse(s) : null);
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // 存不進去（無痕模式等）就繼續玩，不擋畫面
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
  mistakes: { itemIndex: number; chose: string }[],
): Progress {
  const now = new Date().toISOString();
  const prev = [...(p.quizStars[lessonId] ?? [])];
  prev[quizIndex] = Math.max(prev[quizIndex] ?? 0, stars);
  return {
    ...p,
    quizStars: stars > 0 ? { ...p.quizStars, [lessonId]: prev } : p.quizStars,
    quizMistakes: [
      ...p.quizMistakes,
      ...mistakes.map((m) => ({ lessonId, quizIndex, itemIndex: m.itemIndex, chose: m.chose, at: now })),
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

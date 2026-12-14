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
  totalSeconds: number;
}

const KEY = 'chinesewords-progress';

export function emptyProgress(): Progress {
  return { version: 1, chars: {}, quizStars: {}, quizMistakes: [], totalSeconds: 0 };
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
      totalSeconds: r.totalSeconds ?? 0,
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

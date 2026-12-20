/**
 * 看板 #209：南一／翰林全年級擴充的資料架構（純邏輯，不含未查證內容）。
 *
 * 穩定 ID 規則（見 docs/expansion/ARCHITECTURE.md）：
 * - 冊 bookId：  <publisher>-g<grade>-<semester>      例 nani-g1-a
 * - 課 lessonId：<bookId>-l<NN>（兩位數，00 起）      例 hanlin-g3-b-l07
 * - 字 occurrenceId：<lessonId>:<char>（課次脈絡與進度用，不跨課共用）
 * - 字形 glyphId：glyph:<char>（筆順／部首／筆畫跨版本、跨課共用一份）
 * - 讀音 readingId：reading:<char>:<zhuyin>（多音字以讀音區分，語音共用）
 * 舊一年級 ID（k1-00…k1-06、k1b-01…k1b-12）是 legacy alias，永遠可對映，
 * 不改名、不回收；新冊一律用新格式，新增一冊只需加資料，不改核心程式。
 */

export const PUBLISHERS = ['kangxuan', 'nani', 'hanlin'] as const;
export type Publisher = (typeof PUBLISHERS)[number];

export const PUBLISHER_NAMES: Record<Publisher, string> = {
  kangxuan: '康軒',
  nani: '南一',
  hanlin: '翰林',
};

/** index.json 舊版 versions[].id（k/n/h）對映。 */
export const LEGACY_VERSION_IDS: Record<string, Publisher> = {
  k: 'kangxuan',
  n: 'nani',
  h: 'hanlin',
};

export type Semester = 'a' | 'b'; // a=上學期、b=下學期
export const SEMESTER_NAMES: Record<Semester, string> = { a: '上學期', b: '下學期' };

export type BookStatus = 'live-legacy' | 'live' | 'in-progress' | 'not-started';

export interface BookSource {
  /** verified 前不得把該冊標 live（live-legacy 為既有上線冊的豁免，缺口仍要記錄）。 */
  status: 'verified' | 'unverified';
  schoolYear: string | null;
  edition: string | null;
  /** 官方或可查來源 URL；與 bibliography 至少一項。 */
  url: string | null;
  bibliography: string | null;
  capturedAt: string | null;
  gaps: string[];
}

export interface BookRef {
  bookId: string;
  publisher: Publisher;
  grade: number; // 1-6
  semester: Semester;
  status: BookStatus;
  legacyId: string | null;
  /** 查證前一律 null，不填猜測的課數／字數。 */
  lessonCount: number | null;
  charCount: number | null;
  expectedLessonIds: string[] | null;
  source: BookSource;
}

export interface CatalogIndex {
  version: 1;
  books: BookRef[];
}

const BOOK_ID_RE = /^(kangxuan|nani|hanlin)-g([1-6])-([ab])$/;
const LESSON_ID_RE = /^(kangxuan|nani|hanlin)-g([1-6])-([ab])-l(\d{2})$/;
const LEGACY_LESSON_RE = /^k1(b)?-(\d{2})$/;

export function formatBookId(publisher: Publisher, grade: number, semester: Semester): string {
  if (!PUBLISHERS.includes(publisher)) throw new Error(`unknown publisher: ${publisher}`);
  if (!Number.isInteger(grade) || grade < 1 || grade > 6) throw new Error(`grade out of range: ${grade}`);
  if (semester !== 'a' && semester !== 'b') throw new Error(`unknown semester: ${semester}`);
  return `${publisher}-g${grade}-${semester}`;
}

export function parseBookId(bookId: string): { publisher: Publisher; grade: number; semester: Semester } | null {
  const m = BOOK_ID_RE.exec(bookId);
  if (!m) return null;
  return { publisher: m[1] as Publisher, grade: Number(m[2]), semester: m[3] as Semester };
}

export function formatLessonId(bookId: string, lesson: number): string {
  if (!parseBookId(bookId)) throw new Error(`invalid bookId: ${bookId}`);
  if (!Number.isInteger(lesson) || lesson < 0 || lesson > 99) throw new Error(`lesson out of range: ${lesson}`);
  return `${bookId}-l${String(lesson).padStart(2, '0')}`;
}

export function parseLessonId(
  lessonId: string,
): { publisher: Publisher; grade: number; semester: Semester; lesson: number; bookId: string } | null {
  const m = LESSON_ID_RE.exec(lessonId);
  if (!m) return null;
  const publisher = m[1] as Publisher;
  const grade = Number(m[2]);
  const semester = m[3] as Semester;
  return { publisher, grade, semester, lesson: Number(m[4]), bookId: formatBookId(publisher, grade, semester) };
}

/** 舊一年級 lessonId → 新 ID；非 legacy 格式回 null。 */
export function legacyLessonIdToNew(lessonId: string): string | null {
  const m = LEGACY_LESSON_RE.exec(lessonId);
  if (!m) return null;
  return formatLessonId(formatBookId('kangxuan', 1, m[1] ? 'b' : 'a'), Number(m[2]));
}

/** 新 ID → 舊一年級 ID（僅康軒一年級有 legacy alias，其餘回 null）。 */
export function newLessonIdToLegacy(lessonId: string): string | null {
  const p = parseLessonId(lessonId);
  if (!p || p.publisher !== 'kangxuan' || p.grade !== 1) return null;
  return `k1${p.semester === 'b' ? 'b' : ''}-${String(p.lesson).padStart(2, '0')}`;
}

/** 任一格式的 lessonId 正規化為新 ID；無法辨識回 null。 */
export function normalizeLessonId(lessonId: string): string | null {
  return parseLessonId(lessonId) ? lessonId : legacyLessonIdToNew(lessonId);
}

export function occurrenceId(lessonId: string, char: string): string {
  const normalized = normalizeLessonId(lessonId);
  if (!normalized) throw new Error(`invalid lessonId: ${lessonId}`);
  return `${normalized}:${char}`;
}

export function glyphId(char: string): string {
  return `glyph:${char}`;
}

export function readingId(char: string, zhuyin: string): string {
  return `reading:${char}:${zhuyin}`;
}

export interface BookFilter {
  publisher?: Publisher;
  grade?: number;
  semester?: Semester;
  status?: BookStatus;
  /** 比對出版社中文名、bookId、年級文字（如「南一」「3」「三年級」）。 */
  query?: string;
}

export function filterBooks(books: BookRef[], filter: BookFilter): BookRef[] {
  const q = filter.query?.trim();
  return books.filter((b) => {
    if (filter.publisher && b.publisher !== filter.publisher) return false;
    if (filter.grade && b.grade !== filter.grade) return false;
    if (filter.semester && b.semester !== filter.semester) return false;
    if (filter.status && b.status !== filter.status) return false;
    if (q) {
      const haystack = `${PUBLISHER_NAMES[b.publisher]} ${b.bookId} ${b.grade} ${b.grade}年級 ${SEMESTER_NAMES[b.semester]}`;
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export interface LessonSearchEntry {
  lessonId: string;
  title: string;
  chars: string;
  /** 詞彙池（空白分隔，public/content/search-words.json 懶載入）；看板 #222 */
  words?: string;
}

/** 課搜尋：課名、生字或語詞命中即回傳，順序照輸入（目錄順序）。 */
export function searchLessons<T extends LessonSearchEntry>(lessons: T[], query: string): T[] {
  const q = query.trim();
  if (!q) return lessons;
  return lessons.filter((l) => l.title.includes(q) || l.chars.includes(q) || l.lessonId.includes(q) || (l.words ?? '').includes(q));
}

/**
 * 效能上限（標桿量測見 docs/expansion/BENCHMARK-209.md）：
 * 現行單課 JSON 最大 130,910 bytes、index.json 7,337 bytes、
 * 語音單課上限 2.5 MB（tools/check_voice.mjs 既有規則）、
 * 語音預載並行 4（src/speech/voice-library.ts 既有規則）。
 */
export const PERF_LIMITS = {
  catalogIndexMaxBytes: 64 * 1024,
  bookManifestMaxBytes: 64 * 1024,
  lessonJsonMaxBytes: 160 * 1024,
  voicePerLessonMaxBytes: 2_500_000,
  voiceWarmConcurrency: 4,
} as const;

/**
 * 懶載入計畫：首頁只載 catalog index；選冊後載該冊 manifest；
 * 進課才載該課 JSON 與該課語音／美術 scope。不得預載其他冊。
 */
export function lazyLoadPlan(bookId: string, lessonId?: string): string[] {
  if (!parseBookId(bookId)) throw new Error(`invalid bookId: ${bookId}`);
  const steps = ['catalog-index', `book-manifest:${bookId}`];
  if (lessonId) {
    const normalized = normalizeLessonId(lessonId);
    if (!normalized) throw new Error(`invalid lessonId: ${lessonId}`);
    steps.push(`lesson:${normalized}`, `voice-scope:${normalized}`, `art-scope:${normalized}`);
  }
  return steps;
}

/* ------------------------------------------------------------------ */
/* 進度遷移：v1（legacy lessonId 為 key）→ v2（新 lessonId 為 key）     */
/* ------------------------------------------------------------------ */

export interface ProgressLike {
  version: number;
  chars?: Record<string, unknown>;
  dictation?: Record<string, unknown>;
  quizStars?: Record<string, unknown>;
  storyRead?: Record<string, unknown>;
  quizMistakes?: { lessonId: string;[key: string]: unknown }[];
  [key: string]: unknown;
}

export interface MigratedProgress extends ProgressLike {
  version: 2;
  /** 無法對映到已知課的舊進度不丟棄，集中放這裡等人工處理。 */
  orphans: Record<string, unknown>;
}

function remapRecord(
  record: Record<string, unknown> | undefined,
  known: Set<string> | null,
  orphans: Record<string, unknown>,
  bucket: string,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [lessonId, value] of Object.entries(record ?? {})) {
    const normalized = normalizeLessonId(lessonId);
    if (!normalized || (known && !known.has(normalized))) {
      orphans[`${bucket}:${lessonId}`] = value;
      continue;
    }
    out[normalized] = value;
  }
  return out;
}

/**
 * v1 → v2：legacy key 換新 ID；未知課進 orphans（不靜默丟棄）。
 * 回退：遷移前呼叫端須把原始 v1 JSON 另存備份 key（見 ARCHITECTURE.md），
 * 本函式不修改輸入物件。
 */
export function migrateProgressToV2(raw: ProgressLike, knownLessonIds?: string[]): MigratedProgress {
  if (!raw || typeof raw !== 'object') throw new Error('progress must be an object');
  if (raw.version !== 1 && raw.version !== 2) throw new Error(`unsupported progress version: ${raw.version}`);
  const known = knownLessonIds ? new Set(knownLessonIds.map((id) => normalizeLessonId(id) ?? id)) : null;
  const orphans: Record<string, unknown> = { ...((raw.orphans as Record<string, unknown>) ?? {}) };
  const quizMistakes = (raw.quizMistakes ?? []).map((m) => {
    const normalized = normalizeLessonId(m.lessonId);
    return normalized ? { ...m, lessonId: normalized } : m;
  });
  return {
    ...raw,
    version: 2,
    chars: remapRecord(raw.chars, known, orphans, 'chars'),
    dictation: remapRecord(raw.dictation, known, orphans, 'dictation'),
    quizStars: remapRecord(raw.quizStars, known, orphans, 'quizStars'),
    storyRead: remapRecord(raw.storyRead, known, orphans, 'storyRead'),
    quizMistakes,
    orphans,
  };
}

/** 找出進度中指向不存在課的 key（孤兒進度），供檢查器與家長頁提示。 */
export function findOrphanProgress(progress: ProgressLike, knownLessonIds: string[]): string[] {
  const known = new Set(knownLessonIds.map((id) => normalizeLessonId(id) ?? id));
  const orphans: string[] = [];
  for (const bucket of ['chars', 'dictation', 'quizStars', 'storyRead'] as const) {
    for (const lessonId of Object.keys(progress[bucket] ?? {})) {
      const normalized = normalizeLessonId(lessonId);
      if (!normalized || !known.has(normalized)) orphans.push(`${bucket}:${lessonId}`);
    }
  }
  return orphans.sort();
}

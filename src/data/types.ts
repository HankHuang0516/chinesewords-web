export interface RubyChar {
  c: string;
  z: string | null;
}

export interface WordItem {
  w: string;
  ruby: RubyChar[];
}

export interface SentenceItem {
  text: string;
  ruby: RubyChar[];
  pic: string;
  art: string;
  unlearned: string[];
}

export interface CharData {
  char: string;
  zhuyin: string;
  radical: string;
  strokeCount: number;
  hanziWriter: {
    strokes: string[];
    medians: number[][][];
  };
  words: WordItem[];
  sentences: SentenceItem[];
  say: string;
  otherReadings: [string, string[]][];
  gloss: unknown;
  mainWord: unknown;
  moreWords: unknown;
  textbookWords: string[];
}

export interface QuizItem {
  sentence: string;
  blank: number;
  answer: string;
  options: string[];
  pic: string;
  art: string;
  ruby: RubyChar[];
}

export interface QuizBankItem {
  id: string;
  lesson?: string;
  type: string;
  target?: string;
  stem: string;
  options: string[];
  answer: string;
  sentence?: string;
  blank?: number;
  pic?: string;
  art?: string;
  ruby?: RubyChar[];
}

export interface Lesson {
  id: string;
  lesson: number;
  title: string;
  theme: string;
  groups: string[][];
  chars: CharData[];
  quizzes: { afterChars: string[]; items: QuizItem[] }[];
  /** 看板 #637：資料層題庫（翰林3/4/6、南一5），由題庫挑戰站點接上 runtime。 */
  quizBank?: QuizBankItem[];
  story: { title: string; pages: { text: string; ruby: RubyChar[] }[] };
}

export interface LessonIndexEntry {
  id: string;
  term: '上' | '下';
  lesson: number;
  title: string;
  chars: string;
  ready: boolean;
  theme?: string;
  /** 課卡圖示資料欄位（教材來源產生）；畫面改用 Art 插槽 <課號>/cover，不顯示此欄位 */
  icon?: string;
  file?: string;
  /** 出版社（看板 #210）：kangxuan／nani／hanlin；舊 index 無此欄位視為 kangxuan */
  publisher?: string;
}

export interface GradeEntry {
  grade: number;
  open: boolean;
  lessonCount: number;
  charCount: number;
  terms: { term: '上' | '下'; lessons: LessonIndexEntry[] }[];
}

export interface LessonIndex {
  versions: { id: string; name: string; open: boolean }[];
  grades: GradeEntry[];
}

/** index.json 裡所有 ready 的課（程式完全照 index 畫，不寫死課數） */
export function readyLessons(index: LessonIndex): LessonIndexEntry[] {
  return index.grades
    .filter((g) => g.open)
    .flatMap((g) => g.terms.flatMap((t) => t.lessons))
    .filter((l) => l.ready && l.file);
}

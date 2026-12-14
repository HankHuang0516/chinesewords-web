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

export interface Lesson {
  id: string;
  lesson: number;
  title: string;
  theme: string;
  groups: string[][];
  chars: CharData[];
  quizzes: { afterChars: string[]; items: QuizItem[] }[];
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
  /** 課卡圖示（emoji），由教材來源 content_src/build_lessons 產生；Dot 配圖也讀此欄位 */
  icon?: string;
  file?: string;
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

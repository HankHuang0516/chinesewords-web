import { loadLessonMedia } from '../media/shared-media';
import type { Lesson, LessonIndex, QuizBankItem, RubyChar } from './types';

const cache = new Map<string, Promise<unknown>>();

// 下載失敗自動重試：1、2、4、8 秒…之後維持 8 秒，一直試到成功，
// 畫面只顯示載入中，不出現「請稍後再試」（WEB-PLAN 第 10 節）。
export const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000];

export class HttpError extends Error {
  constructor(public status: number, url: string) {
    super(`載入失敗 ${url} HTTP ${status}`);
  }
}

export async function fetchJsonWithRetry<T>(
  url: string,
  delays: number[] = RETRY_DELAYS_MS,
  doFetch: typeof fetch = fetch,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<T> {
  let attempt = 0;
  for (;;) {
    try {
      // A connection can remain pending after the network has recovered.
      // Treat a stalled response or JSON body like other transient failures.
      const controller = new AbortController();
      let timeout: ReturnType<typeof setTimeout>;
      const deadline = new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          reject(new Error('Content download timed out'));
          controller.abort();
        }, 15_000);
      });
      try {
        const download = doFetch(url, { signal: controller.signal }).then(async r => {
          if (!r.ok) throw new HttpError(r.status, url);
          return (await r.json()) as T;
        });
        return await Promise.race([download, deadline]);
      } finally {
        clearTimeout(timeout!);
      }
    } catch (e) {
      // 404＝課不存在，不要一直重試，直接讓畫面顯示「還沒準備好」；
      // 網路錯誤/5xx 才一直重試，恢復後自動進得去。
      if (e instanceof HttpError && e.status === 404) throw e;
      const delay = delays[Math.min(attempt, delays.length - 1)];
      attempt += 1;
      await sleep(delay);
      void e;
    }
  }
}

function fetchJson<T>(url: string, validate?: (value: T) => void): Promise<T> {
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetchJsonWithRetry<T>(url).then((value) => {
      validate?.(value);
      return value;
    });
    cache.set(url, p);
    // 404 或不符教材身分的回應不要留在 cache，下次進來重新試
    p.catch(() => cache.delete(url));
  }
  return p;
}

// content 跟著 Vite base 走（/AiHankApps/chinesewords/content/…），
// 每課 JSON 進了那一課才下載（loadLesson 只在進課時呼叫）。
const CONTENT_BASE = `${import.meta.env.BASE_URL}content/`;

export function loadIndex(): Promise<LessonIndex> {
  return fetchJson<LessonIndex>(`${CONTENT_BASE}index.json`, (index) => {
    // The home/map screens traverse these arrays immediately. A successful
    // HTTP response with missing structure must not poison the shared cache.
    if (!index) throw new Error('INDEX_RESPONSE_INVALID');
    if (!Array.isArray(index.versions)) throw new Error('INDEX_RESPONSE_INVALID');
    if (!Array.isArray(index.grades)) throw new Error('INDEX_RESPONSE_INVALID');
    if (index.versions.some((version) => !version || typeof version !== 'object'))
      throw new Error('INDEX_RESPONSE_INVALID');
    for (const grade of index.grades) {
      if (!grade || !Array.isArray(grade.terms)) throw new Error('INDEX_RESPONSE_INVALID');
      for (const term of grade.terms) {
        if (!term || !Array.isArray(term.lessons)) throw new Error('INDEX_RESPONSE_INVALID');
        if (term.lessons.some((lesson) => !lesson || typeof lesson !== 'object'))
          throw new Error('INDEX_RESPONSE_INVALID');
      }
    }
  });
}

// Instructor-approved Taiwanese classifier reading. The base character and
// the noun 個子 retain their authored pronunciation. 某個 is ㄍㄜˋ in 簡編本.
export function classifierReading(ruby: RubyChar[]): RubyChar[] {
  return ruby.map((item, i) => item.c === '個' && item.z === 'ㄍㄜˋ' && /[一二三四五六七八九十百千萬億零兩這那每幾各]/.test(ruby[i - 1]?.c ?? '')
    ? { ...item, z: '˙ㄍㄜ' }
    : item);
}

// 翰林二年級、南一三年級 47 課的「另一個讀音」只寫了音（'ㄋㄢˋ'），其他課是 [音, 詞]；
// 不統一的話，按下「另一個讀音」整頁變空白（2026-12-23）。
export function otherReadingPairs(raw: unknown): [string, string[]][] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): [string, string[]][] => {
    if (typeof item === 'string') return item ? [[item, []]] : [];
    if (!Array.isArray(item) || typeof item[0] !== 'string' || !item[0]) return [];
    return [[item[0], Array.isArray(item[1]) ? item[1].filter((w): w is string => typeof w === 'string') : []]];
  });
}

// The original lesson and optional supplement feed the same QuizBank UI.
function invalidQuizBank(items: QuizBankItem[] | undefined): boolean {
  return !Array.isArray(items) || items.some(item => !item || typeof item.id !== 'string' ||
        typeof item.stem !== 'string' || typeof item.type !== 'string' ||
        typeof item.answer !== 'string' || !Array.isArray(item.options) ||
        item.options.some(option => typeof option !== 'string') ||
        (item.options.length > 0 && !item.options.includes(item.answer)) ||
        (item.ruby !== undefined && (!Array.isArray(item.ruby) || item.ruby.some(r => !r || typeof r.c !== 'string'))));
}

const lessons = new Map<string, Promise<Lesson>>();
export function loadLesson(id: string): Promise<Lesson> {
  const cached = lessons.get(id);
  if (cached) return cached;
  const fix = <T extends { ruby: RubyChar[] }>(item: T): T => ({ ...item, ruby: classifierReading(item.ruby) });
  // 看板 #222：逐冊補題 702 題存 supplement 分片，進課時併入 quizBank。
  const supplement = Promise.all(['quiz-bank-222-a.json', 'quiz-bank-222-b.json'].map(async (f) => {
    const url = `${CONTENT_BASE}${f}`;
    const raw = fetchJson<Record<string, QuizBankItem[]>>(url, (part) => {
      if (!part || typeof part !== 'object' || Array.isArray(part))
        throw new Error('QUIZ_SUPPLEMENT_INVALID');
    });
    let part: Record<string, QuizBankItem[]>;
    try {
      part = await raw;
    } catch (error) {
      // The supplement is optional when absent (404), not when a successful
      // response is corrupt. Let the existing error/re-entry path recover it.
      if (error instanceof HttpError && error.status === 404) return [];
      throw error;
    }
    if (!Object.prototype.hasOwnProperty.call(part, id)) return [];
    const items = part[id];
    if (invalidQuizBank(items)) {
      // Only reject the requested lesson's invalid rows. Other lessons can
      // still use valid rows, and a stale rejection must not evict a new fetch.
      if (cache.get(url) === raw) cache.delete(url);
      throw new Error('QUIZ_SUPPLEMENT_INVALID');
    }
    return items;
  })).then((parts) => parts.flat());
  const lessonUrl = `${CONTENT_BASE}${id}.json`;
  const rawLesson = fetchJson<Lesson>(lessonUrl, (lesson) => {
    // Verify identity before the raw HTTP promise can become a cache hit.
    if (!lesson || lesson.id !== id) throw new Error('LESSON_RESPONSE_MISMATCH');
    // The map consumes these fields directly, outside normalization.
    if (typeof lesson.title !== 'string') throw new Error('LESSON_RESPONSE_INVALID');
    // An absent bank is normal for lessons without a bank; a present,
    // malformed bank cannot be used or cached under this lesson ID.
    if (lesson.quizBank !== undefined && invalidQuizBank(lesson.quizBank))
      throw new Error('LESSON_RESPONSE_INVALID');
    if (!Array.isArray(lesson.groups) || lesson.groups.some(group => !Array.isArray(group) || group.some(char => typeof char !== 'string')))
      throw new Error('LESSON_RESPONSE_INVALID');
    // The writing screen reads the stroke algorithms' geometry directly.
    // Reject truncated geometry before caching; retain authoring data exactly.
    for (const char of lesson.chars) {
      // Word flow uses w for the spoken prompt and distractors, and ruby
      // for actual answer slots. They must refer to the same nonempty word.
      for (const word of char.words) {
        if (typeof word.w !== 'string' || !word.w.trim()) throw new Error('LESSON_RESPONSE_INVALID');
        if (!Array.isArray(word.ruby) || word.ruby.map(r => r.c).join('') !== word.w)
          throw new Error('LESSON_RESPONSE_INVALID');
      }
      // The sentence prompt, displayed ruby and draggable slots must agree.
      // The practice UI skips punctuation; a sentence without any playable
      // slots cannot complete even when its text and ruby otherwise match.
      for (const sentence of char.sentences) {
        if (typeof sentence.text !== 'string' || !sentence.text.trim()) throw new Error('LESSON_RESPONSE_INVALID');
        if (!Array.isArray(sentence.ruby) || sentence.ruby.map(r => r.c).join('') !== sentence.text)
          throw new Error('LESSON_RESPONSE_INVALID');
        if (!sentence.ruby.some(r => r.z !== null || /[\u4e00-\u9fff]/.test(r.c)))
          throw new Error('LESSON_RESPONSE_INVALID');
      }
      const writer = char.hanziWriter;
      if (!writer || typeof writer !== 'object') throw new Error('LESSON_RESPONSE_INVALID');
      if (!Array.isArray(writer.strokes)) throw new Error('LESSON_RESPONSE_INVALID');
      if (!Array.isArray(writer.medians)) throw new Error('LESSON_RESPONSE_INVALID');
      if (!Number.isInteger(char.strokeCount) || char.strokeCount < 1)
        throw new Error('LESSON_RESPONSE_INVALID');
      if (writer.strokes.length !== char.strokeCount || writer.medians.length !== char.strokeCount)
        throw new Error('LESSON_RESPONSE_INVALID');
      if (writer.strokes.some(stroke => typeof stroke !== 'string' || !stroke.trim()))
        throw new Error('LESSON_RESPONSE_INVALID');
      for (const median of writer.medians) {
        if (!Array.isArray(median) || median.length < 2) throw new Error('LESSON_RESPONSE_INVALID');
        if (median.some(point => !Array.isArray(point) || point.length !== 2 || point.some(n => !Number.isFinite(n))))
          throw new Error('LESSON_RESPONSE_INVALID');
        if (!median.some(([x, y]) => x !== median[0][0] || y !== median[0][1]))
          throw new Error('LESSON_RESPONSE_INVALID');
      }
    }
    // Storybook reads the first page immediately. Its illustration and
    // narration use text, while the visible page uses ruby. Reject incomplete
    // or contradictory story content before it becomes a cached lesson.
    if (!lesson.story || !Array.isArray(lesson.story.pages))
      throw new Error('LESSON_RESPONSE_INVALID');
    if (lesson.story.pages.length === 0) throw new Error('LESSON_RESPONSE_INVALID');
    if (typeof lesson.story.title !== 'string' || !lesson.story.title.trim())
      throw new Error('LESSON_RESPONSE_INVALID');
    for (const page of lesson.story.pages) {
      if (!page || typeof page.text !== 'string' || !page.text.trim())
        throw new Error('LESSON_RESPONSE_INVALID');
      if (!Array.isArray(page.ruby) || page.ruby.map(r => r?.c).join('') !== page.text)
        throw new Error('LESSON_RESPONSE_INVALID');
    }
    // Quiz uses ruby[blank] for the actual slot and answer for the saved
    // mistake identity. The options must contain that same correct character.
    // Reject malformed successful responses before caching; empty quiz lists
    // remain valid for lessons without a quiz.
    for (const quiz of lesson.quizzes) {
      for (const item of quiz.items) {
        if (!Number.isInteger(item.blank) || item.blank < 0 || item.blank >= item.ruby.length)
          throw new Error('LESSON_RESPONSE_INVALID');
        if (typeof item.answer !== 'string' || item.ruby[item.blank]?.c !== item.answer)
          throw new Error('LESSON_RESPONSE_INVALID');
        if (!Array.isArray(item.options) || item.options.some(option => typeof option !== 'string'))
          throw new Error('LESSON_RESPONSE_INVALID');
        if (!item.options.includes(item.answer)) throw new Error('LESSON_RESPONSE_INVALID');
      }
    }
  });
  const p = Promise.all([rawLesson, supplement, loadLessonMedia(id)]).then(([lesson, extra]) => ({
    ...lesson,
    quizBank: [...(lesson.quizBank ?? []), ...extra],
    chars: lesson.chars.map(char => ({ ...char, otherReadings: otherReadingPairs(char.otherReadings), words: char.words.map(fix), sentences: char.sentences.map(fix) })),
    quizzes: lesson.quizzes.map(quiz => ({ ...quiz, items: quiz.items.map(fix) })),
    story: { ...lesson.story, pages: lesson.story.pages.map(fix) },
  }));
  lessons.set(id, p);
  p.catch(() => {
    lessons.delete(id);
    // Normalization may fail even when the HTTP promise fulfilled. Evict
    // that raw response too, so the next visit can fetch corrected content.
    if (cache.get(lessonUrl) === rawLesson) cache.delete(lessonUrl);
  });
  return p;
}

import type { Lesson, LessonIndex } from './types';
import imageMemoryRows from './bpmf-image-memory.json';

// The Ministry recording filenames follow the 37 consecutive symbols ㄅ–ㄩ.
// Tests compare this mapping with public/audio/bpmf/SOURCE.json, independently
// of the downloaded lesson and its quiz records.
const bpmfAudioNames = 'b p m f d t n l g k h j q x zh ch sh r z c s a o e eh ai ei ao ou an en ang eng er i u yu'.split(' ');
const bpmfWords = new Map(imageMemoryRows.map(row => [row.symbol, row.word]));
function validBpmfCardPrompt(symbol: string, say: string): boolean {
  const audioName = bpmfAudioNames[symbol.charCodeAt(0) - 'ㄅ'.charCodeAt(0)];
  const word = bpmfWords.get(symbol);
  if (!audioName || !word) return false;
  const prefix = `[[audio/bpmf/sym-${audioName}.mp3]]`;
  return say.startsWith(prefix) && say.slice(prefix.length) === word;
}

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
    const lessonIds = new Set<string>();
    for (const grade of index.grades) {
      if (!grade || !Array.isArray(grade.terms)) throw new Error('INDEX_RESPONSE_INVALID');
      for (const term of grade.terms) {
        if (!term || !Array.isArray(term.lessons)) throw new Error('INDEX_RESPONSE_INVALID');
        if (term.lessons.some((lesson) => !lesson || typeof lesson !== 'object'
          || typeof lesson.chars !== 'string' || typeof lesson.title !== 'string'))
          throw new Error('INDEX_RESPONSE_INVALID');
        // Lesson IDs are route and progress identities, not display labels.
        // Reject unusable or shared IDs before rendering clickable cards.
        for (const lesson of term.lessons) {
          if (typeof lesson.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lesson.id))
            throw new Error('INDEX_RESPONSE_INVALID');
          if (lessonIds.has(lesson.id)) throw new Error('INDEX_RESPONSE_INVALID');
          lessonIds.add(lesson.id);
        }
      }
    }
  });
}

export function loadLesson(id: string): Promise<Lesson> {
  return fetchJson<Lesson>(`${CONTENT_BASE}${id}.json`, (lesson) => {
    // A successful HTTP response may still contain an unrelated lesson
    // or null. Never cache it under the requested lesson ID.
    if (!lesson || lesson.id !== id) throw new Error('LESSON_RESPONSE_MISMATCH');
    // The lesson map traverses these fields immediately. Reject a malformed
    // same-ID response before it can render or enter the shared cache.
    if (typeof lesson.title !== 'string') throw new Error('LESSON_RESPONSE_INVALID');
    if (!Array.isArray(lesson.groups) || lesson.groups.some(group => !Array.isArray(group) || group.some(char => typeof char !== 'string')))
      throw new Error('LESSON_RESPONSE_INVALID');
    if (!Array.isArray(lesson.chars) || lesson.chars.some(char => !char || typeof char !== 'object'))
      throw new Error('LESSON_RESPONSE_INVALID');
    // The map resumes from the first unlearned card in chars, while its
    // visible stations and quiz unlocks come from groups. Both must describe
    // the same ordered symbols; otherwise a child can have no playable station.
    const stations = lesson.groups.flat();
    if (lesson.groups.some(group => group.length === 0)) throw new Error('LESSON_RESPONSE_INVALID');
    // Matching arrays alone can still describe an empty course, repeated
    // progress identities or an unusable card. BPMF teaches the 37 single
    // Mandarin phonetic symbols; an invalid station must not enter the cache.
    if (id.startsWith('bpmf-')) {
      if (stations.length === 0) throw new Error('LESSON_RESPONSE_INVALID');
      if (stations.some(symbol => !/^[ㄅ-ㄩ]$/.test(symbol))) throw new Error('LESSON_RESPONSE_INVALID');
      if (new Set(stations).size !== stations.length) throw new Error('LESSON_RESPONSE_INVALID');
      // The lesson ID and internally consistent card/quiz data do not prove
      // that these are the approved symbols for this basic lesson. Match the
      // existing independent image-memory curriculum, including its order.
      const assigned = imageMemoryRows.filter(row => row.level === id).map(row => row.symbol);
      if (assigned.length && (stations.length !== assigned.length ||
          stations.some((symbol, i) => symbol !== assigned[i])))
        throw new Error('LESSON_RESPONSE_INVALID');
    }
    if (stations.length !== lesson.chars.length || stations.some((symbol, i) => symbol !== lesson.chars[i].char))
      throw new Error('LESSON_RESPONSE_INVALID');
    // CharFlow reads both arrays even on the image-memory step. Empty
    // arrays are valid; absent or non-array data must not enter the cache.
    for (const char of lesson.chars) {
      // Quiz choices fall back to this annotation when the question has no
      // ruby reading; an object or number crashes Ruby's character iteration.
      if (typeof char.zhuyin !== 'string') throw new Error('LESSON_RESPONSE_INVALID');
      if (!Array.isArray(char.words)) throw new Error('LESSON_RESPONSE_INVALID');
      if (!Array.isArray(char.sentences)) throw new Error('LESSON_RESPONSE_INVALID');
      // CharFlow prepares both question sets before showing the first image.
      // Valid outer arrays can still contain broken entries or annotations.
      const validRuby = (ruby: unknown): boolean => Array.isArray(ruby)
        && ruby.every(item => item && typeof item.c === 'string'
          && (item.z === null || typeof item.z === 'string'));
      if (char.words.some(word => !word || typeof word.w !== 'string' || !validRuby(word.ruby)))
        throw new Error('LESSON_RESPONSE_INVALID');
      if (char.sentences.some(sentence => !sentence || typeof sentence.text !== 'string' || !validRuby(sentence.ruby)))
        throw new Error('LESSON_RESPONSE_INVALID');
      // The stroke screen uses the representative spoken text immediately
      // and expands alternate readings as [reading, words] pairs. Keep
      // legitimate empty lists, but reject incomplete successful responses.
      if (typeof char.say !== 'string' || !char.say.trim()) throw new Error('LESSON_RESPONSE_INVALID');
      // Matching a quiz to its card is not sufficient if both downloaded
      // records point to a different symbol or example. Verify the card
      // against the independent approved source before either can render.
      if (id.startsWith('bpmf-') && !validBpmfCardPrompt(char.char, char.say))
        throw new Error('LESSON_RESPONSE_INVALID');
      if (!Array.isArray(char.otherReadings)) throw new Error('LESSON_RESPONSE_INVALID');
      for (const entry of char.otherReadings) {
        if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== 'string')
          throw new Error('LESSON_RESPONSE_INVALID');
        if (!Array.isArray(entry[1]) || entry[1].some(word => typeof word !== 'string'))
          throw new Error('LESSON_RESPONSE_INVALID');
      }
      // Both HanziWriter and the clay-writing surface need the same complete
      // stroke geometry. A truncated successful response must not lock the
      // learner in an animation or become a cached unusable lesson.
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
        // A zero-length median cannot advance the clay writing projection.
        // Adjacent duplicate points are OK if the complete stroke has direction.
        if (!median.some(([x, y]) => x !== median[0][0] || y !== median[0][1]))
          throw new Error('LESSON_RESPONSE_INVALID');
      }
    }
    // Empty or absent stories are intentional kindergarten placeholders.
    // If pages are supplied, validate before a malformed HTTP 200 response
    // can create an unusable story station or poison the shared lesson cache.
    if (lesson.story != null) {
      const story = lesson.story;
      if (typeof story !== 'object' || typeof story.title !== 'string'
        || !Array.isArray(story.pages)) throw new Error('LESSON_RESPONSE_INVALID');
      for (const page of story.pages) {
        if (!page || typeof page.text !== 'string' || !page.text.trim()
          || !Array.isArray(page.ruby) || page.ruby.length === 0
          || page.ruby.some(item => !item || typeof item.c !== 'string'
            || (item.z !== null && typeof item.z !== 'string')))
          throw new Error('LESSON_RESPONSE_INVALID');
      }
    }
    if (!Array.isArray(lesson.quizzes)) throw new Error('LESSON_RESPONSE_INVALID');
    // The map creates one quiz station per group. Every station must have
    // a playable quiz, and no unseen quiz may block the story unlock.
    if (lesson.quizzes.length !== lesson.groups.length) throw new Error('LESSON_RESPONSE_INVALID');
    // A quiz can be structurally incomplete even when the top-level array
    // exists. Do not cache content that would crash or cannot be answered.
    for (const [quizIndex, quiz] of lesson.quizzes.entries()) {
      if (!quiz || !Array.isArray(quiz.items)) throw new Error('LESSON_RESPONSE_INVALID');
      if (quiz.items.length === 0) throw new Error('LESSON_RESPONSE_INVALID');
      for (const item of quiz.items) {
        if (!item) throw new Error('LESSON_RESPONSE_INVALID');
        // Every BPMF quiz is a listening question. Missing or malformed
        // speech changes the question mode or crashes speechParts at render.
        if (id.startsWith('bpmf-') && (typeof item.say !== 'string' || !item.say.trim()))
          throw new Error('LESSON_RESPONSE_INVALID');
        // An absent illustration uses the listening button; a supplied
        // description must be text for the art hash. Never cache wrong types.
        if (item.art != null && typeof item.art !== 'string')
          throw new Error('LESSON_RESPONSE_INVALID');
        if (!Array.isArray(item.ruby) || item.ruby.some(ruby => !ruby || typeof ruby.c !== 'string'
          || (ruby.z !== null && typeof ruby.z !== 'string')))
          throw new Error('LESSON_RESPONSE_INVALID');
        if (!Array.isArray(item.options) || item.options.some(option => typeof option !== 'string'))
          throw new Error('LESSON_RESPONSE_INVALID');
        // Listening questions need distinct, visible phonetic-symbol choices.
        // Matching the answer to the blank is insufficient when both are
        // empty, or the only choice gives the answer away.
        if (id.startsWith('bpmf-')) {
          if (item.options.length < 2) throw new Error('LESSON_RESPONSE_INVALID');
          if (item.options.some(option => !/^[ㄅ-ㄩ]$/.test(option))) throw new Error('LESSON_RESPONSE_INVALID');
          if (new Set(item.options).size !== item.options.length) throw new Error('LESSON_RESPONSE_INVALID');
        }
        if (typeof item.answer !== 'string' || !item.options.includes(item.answer))
          throw new Error('LESSON_RESPONSE_INVALID');
        // TileBoard renders and grades the ruby at blank, not answer alone.
        if (!Number.isInteger(item.blank) || item.blank < 0 || item.blank >= item.ruby.length)
          throw new Error('LESSON_RESPONSE_INVALID');
        if (item.ruby[item.blank]?.c !== item.answer) throw new Error('LESSON_RESPONSE_INVALID');
        // BPMF's generator uses the same learned symbol card for the
        // answer, recorded prompt and representative illustration. A
        // well-typed but cross-wired question otherwise penalizes a child
        // for selecting the symbol actually shown or requested.
        if (id.startsWith('bpmf-')) {
          const target = lesson.chars.find(card =>
            card.char === item.answer && lesson.groups[quizIndex].includes(card.char));
          if (!target) throw new Error('LESSON_RESPONSE_INVALID');
          if (item.say !== target.say) throw new Error('LESSON_RESPONSE_INVALID');
          // Missing art is a supported audio-only question.
          if (item.art && item.art !== target.say.replace(/\[\[[^\]]*\]\]/g, ''))
            throw new Error('LESSON_RESPONSE_INVALID');
        }
      }
    }
  });
}

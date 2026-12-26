// 看板 #209：全數內容檢查。缺課／缺字／注音／筆順／詞彙／例句／測驗／
// 語音／圖片缺漏、重複 ID、孤兒進度、舊存檔不相容、未查證來源上線，一律失敗。
// 標桿下限來自現行一年級逐筆盤點（docs/expansion/BENCHMARK-209.md）。
// 用法：node scripts/check-content.mjs [--progress <進度JSON路徑>]
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadVoiceManifest } from './voice-manifest.mjs';

export const BENCHMARK = {
  wordsPerChar: 2, // 現行 272 字全數恰 2 詞
  sentencesPerChar: 1, // 現行每字 1–2 句
  quizItemsPerGroup: 5, // 現行 66 組全數 5 題
  quizOptions: 4, // 現行 330 題全數 4 選項
  storyPages: 5, // 現行 19 課全數 5 頁
};

// 看板 #1013：南一四年級補回每回至少 5 題，「只放行 23 回」名單已拿掉。

const PUBLISHERS = ['kangxuan', 'nani', 'hanlin'];
const BOOK_ID_RE = /^(kangxuan|nani|hanlin)-g([1-6])-([ab])$/;

/**
 * 故事一頁要把話講完：不能停在逗號、冒號、分號，也不能把一段「」拆到兩頁
 * （孩子念到「隔天，」就停住等翻頁）。這幾本文字和老師錄音要一起換，換好就從名單拿掉；
 * 名單上的書如果已經沒有半句，檢查也會失敗，不會一直留著。
 */
export const STORY_CUT_PENDING = new Set([
  'nani-g4-a-l01', 'nani-g4-a-l04', 'nani-g4-a-l07',
]);

export function storyPageCut(text) {
  const s = (text ?? '').trim();
  return !/[。！？…」』]$/u.test(s) || s.split('「').length !== s.split('」').length;
}

/**
 * 生字念法（say）是「總複習」白紙默寫唯一的線索：一定要帶一個有這個字的詞，而且詞要在這個字的詞表裡，
 * 不可以是課文切壞的字（「口轉的轉」「們將的將」）。真的沒有詞可以分辨的人工列在這裡。
 */
export const SAY_EXCEPTIONS = new Set([
  '個子的個',
  '它，它是玩具的它',
  '牠，牠是小狗的牠',
  '妳，妳是女生的妳',
  '咦，咦的咦',
  // 老師錄音還沒過關，先照舊；補錄好就從這裡拿掉
  '咧', '郭', '袪', '塞', '蒂', '塞，塞', '似，似', '臨，臨', '酒，米酒的酒',
]);

export function sayWord(c) {
  const table = [
    ...(c.words ?? []).map((w) => [w.w, w.ruby.map((r) => r.z).join('.')]),
    ...[c.mainWord, ...(c.moreWords ?? [])].filter(Array.isArray),
    ...(c.textbookWords ?? []).map((w) => (Array.isArray(w) ? w : [w])),
  ].filter(([w]) => w?.length > 1 && w.includes(c.char));
  const body = new RegExp(`^${c.char}，(.+)的${c.char}$`).exec(c.say ?? '')?.[1];
  const found = table.filter(([w]) => (body ? body === w : c.say?.includes(w)));
  return found.find(([, z]) => z) ?? found[0];
}

function rubyText(ruby) {
  return (ruby ?? []).map((r) => r.c).join('');
}

const STANDARD_STROKES = new Map(Object.entries(JSON.parse(
  readFileSync(new URL('../data/stroke-fixes.json', import.meta.url), 'utf8')).counts)
  .flatMap(([count, chars]) => [...chars].map((ch) => [ch, Number(count)])));
const otherReadingPairs = (list) => (list ?? []).map((o) => (Array.isArray(o) ? [o[0], o[1] ?? []] : [o, []]));

/**
 * 純函式檢查（測試以故意缺漏 fixture 呼叫，證明會失敗）。
 * input: { index, lessons: {lessonId: lesson}, books, voiceManifest,
 *          allowedFallback, artManifest, progress? }
 * 回傳 { errors: [{code, message}], warnings: [...], stats }
 */
export function validateContent(input) {
  const errors = [];
  const warnings = [];
  const err = (code, message) => errors.push({ code, message });
  const warn = (code, message) => warnings.push({ code, message });
  const { index, lessons, books, voiceManifest, allowedFallback, artManifest, progress } = input;

  /* ---- 冊登錄表：3 出版社 × 6 年級 × 2 學期 = 36 冊，缺一冊就失敗 ---- */
  const bookIds = new Set();
  for (const book of books?.books ?? []) {
    if (bookIds.has(book.bookId)) err('duplicate-book-id', `重複 bookId：${book.bookId}`);
    bookIds.add(book.bookId);
    const m = BOOK_ID_RE.exec(book.bookId ?? '');
    if (!m) { err('invalid-book-id', `bookId 格式錯誤：${book.bookId}`); continue; }
    if (m[1] !== book.publisher || Number(m[2]) !== book.grade || m[3] !== book.semester) {
      err('book-id-mismatch', `${book.bookId} 與 publisher/grade/semester 不一致`);
    }
    const src = book.source ?? {};
    if (book.status === 'live') {
      // 新冊上線必須先查證來源；查不到就停下回報，不得猜（母卡 #208 鐵則）。
      if (src.status !== 'verified') err('unverified-source-live', `${book.bookId} 來源未查證不得標 live`);
      if (!src.schoolYear) err('missing-school-year', `${book.bookId} 缺學年度`);
      if (!src.edition) err('missing-edition', `${book.bookId} 缺版次`);
      if (!src.url && !src.bibliography) err('missing-source-ref', `${book.bookId} 缺來源 URL 或書目`);
      if (!src.capturedAt) err('missing-captured-at', `${book.bookId} 缺擷取日期`);
    }
    if (book.status === 'live-legacy' && src.status !== 'verified') {
      warn('legacy-source-gap', `${book.bookId} 既有上線冊來源未完整查證：${(src.gaps ?? []).join('；')}`);
    }
    if (book.status === 'not-started' && (book.lessonCount != null || book.charCount != null)) {
      err('unverified-counts', `${book.bookId} 未查證不得填課數／字數`);
    }
    // in-progress 冊課檔尚未 ready（資產未齊不 open），lessons 只載 ready 課；
    // 其 expectedLessonIds 由該年級專屬檢查器核對檔案存在，此處只查已上線冊。
    if (book.status === 'live' || book.status === 'live-legacy') {
      for (const expectedId of book.expectedLessonIds ?? []) {
        if (!lessons[expectedId]) err('missing-lesson', `${book.bookId} 預期課不存在：${expectedId}`);
      }
    }
  }
  for (const publisher of PUBLISHERS) {
    for (let grade = 1; grade <= 6; grade++) {
      for (const semester of ['a', 'b']) {
        const bookId = `${publisher}-g${grade}-${semester}`;
        if (!bookIds.has(bookId)) err('missing-book', `登錄表缺冊：${bookId}`);
      }
    }
  }

  /* ---- index 與課檔對照 ---- */
  const indexLessonIds = new Set();
  let readyCount = 0;
  for (const grade of index?.grades ?? []) {
    const entries = (grade.terms ?? []).flatMap((t) => t.lessons ?? []);
    if (grade.open) {
      if (grade.lessonCount !== entries.length) {
        err('index-lesson-count', `${grade.grade}年級 index lessonCount=${grade.lessonCount} 與課清單 ${entries.length} 不符`);
      }
      const charTotal = entries.reduce((n, l) => n + [...(l.chars ?? '')].length, 0);
      if (grade.charCount !== charTotal) {
        err('index-char-count', `${grade.grade}年級 index charCount=${grade.charCount} 與課清單字數 ${charTotal} 不符`);
      }
    }
    for (const entry of entries) {
      if (indexLessonIds.has(entry.id)) err('duplicate-lesson-id', `index 重複課 ID：${entry.id}`);
      indexLessonIds.add(entry.id);
      if (!entry.ready) continue;
      readyCount++;
      if (!entry.file) err('ready-without-file', `${entry.id} ready 但無 file`);
      const lesson = lessons[entry.id];
      if (!lesson) { err('missing-lesson', `index 有課但課檔不存在：${entry.id}`); continue; }
      const chars = (lesson.chars ?? []).map((c) => c.char).join('');
      if (chars !== entry.chars) err('index-chars-mismatch', `${entry.id} 課檔生字與 index chars 不符`);
    }
  }
  for (const lessonId of Object.keys(lessons)) {
    if (!indexLessonIds.has(lessonId)) err('orphan-lesson-file', `課檔不在 index：${lessonId}`);
  }

  /* ---- 語音／美術覆蓋集合 ---- */
  const voiceTexts = new Set((voiceManifest?.entries ?? []).map((e) => e.text));
  const fallbackTexts = new Set(allowedFallback?.texts ?? []);
  const voiceIds = new Set();
  for (const e of voiceManifest?.entries ?? []) {
    if (voiceIds.has(e.id)) err('duplicate-voice-id', `語音 manifest 重複 ID：${e.id}`);
    voiceIds.add(e.id);
  }
  const artByLesson = new Map();
  const artIds = new Set();
  for (const e of artManifest?.entries ?? []) {
    if (artIds.has(e.id)) err('duplicate-art-id', `美術 manifest 重複 ID：${e.id}`);
    artIds.add(e.id);
    if (!artByLesson.has(e.lesson)) artByLesson.set(e.lesson, new Set());
    artByLesson.get(e.lesson).add(e.art);
  }
  const checkVoice = (lessonId, kind, text) => {
    if (text && !voiceTexts.has(text) && !fallbackTexts.has(text)) {
      err('missing-voice', `${lessonId} ${kind} 無語音且不在 allowed-fallback：${text}`);
    }
  };
  const checkArt = (lessonId, kind, art) => {
    if (!art) { err('missing-art', `${lessonId} ${kind} 缺 art 描述`); return; }
    if (!artByLesson.get(lessonId)?.has(art)) {
      err('missing-art-entry', `${lessonId} ${kind} 美術 manifest 無此圖：${art}`);
    }
  };

  /* ---- 逐課逐字 ---- */
  const stats = { lessons: 0, chars: 0, words: 0, sentences: 0, quizItems: 0, storyPages: 0 };
  const sayByReading = new Map();
  for (const [lessonId, lesson] of Object.entries(lessons)) {
    stats.lessons++;
    const chars = lesson.chars ?? [];
    stats.chars += chars.length;
    if (chars.length === 0) err('empty-lesson', `${lessonId} 無生字`);
    const seen = new Set();
    for (const c of chars) {
      if (seen.has(c.char)) err('duplicate-char', `${lessonId} 生字重複：${c.char}`);
      seen.add(c.char);
      if (!c.zhuyin) err('missing-zhuyin', `${lessonId} ${c.char} 缺注音`);
      if (!c.radical) err('missing-radical', `${lessonId} ${c.char} 缺部首`);
      if (!Number.isInteger(c.strokeCount) || c.strokeCount <= 0) {
        err('missing-stroke-count', `${lessonId} ${c.char} 筆畫數錯誤`);
      }
      const strokes = c.hanziWriter?.strokes ?? [];
      const medians = c.hanziWriter?.medians ?? [];
      if (strokes.length === 0) err('missing-stroke-order', `${lessonId} ${c.char} 缺筆順`);
      if (strokes.length !== medians.length) {
        err('stroke-median-mismatch', `${lessonId} ${c.char} 筆順 ${strokes.length} 與 medians ${medians.length} 不符`);
      }
      // 畫面寫「幾畫」、動畫就要寫幾筆，沒有例外；同一個字每一課都要一樣（標準表 data/stroke-fixes.json）
      if (c.strokeCount !== strokes.length) {
        err('stroke-count-mismatch', `${lessonId} ${c.char} 寫 ${c.strokeCount} 畫，筆順卻有 ${strokes.length} 筆`);
      }
      const standard = STANDARD_STROKES.get(c.char);
      if (standard === undefined) err('stroke-count-unknown', `${lessonId} ${c.char} 不在 data/stroke-fixes.json 的 counts，先查《簡編本》筆畫數補上`);
      else if (c.strokeCount !== standard) err('stroke-count-not-standard', `${lessonId} ${c.char} 寫 ${c.strokeCount} 畫，標準是 ${standard} 畫`);
      for (const [reading, words] of otherReadingPairs(c.otherReadings)) {
        if (!words.length) err('other-reading-without-word', `${lessonId} ${c.char} 另一個讀音 ${reading} 沒有例詞（data/other-readings.json 補例詞或拿掉）`);
      }
      if ((c.words ?? []).length < BENCHMARK.wordsPerChar) {
        err('missing-words', `${lessonId} ${c.char} 詞彙 ${(c.words ?? []).length} < 標桿 ${BENCHMARK.wordsPerChar}`);
      }
      for (const w of c.words ?? []) {
        stats.words++;
        if (rubyText(w.ruby) !== w.w) err('word-ruby-mismatch', `${lessonId} ${c.char} 詞「${w.w}」ruby 不符`);
        checkVoice(lessonId, 'word', w.w);
      }
      if ((c.sentences ?? []).length < BENCHMARK.sentencesPerChar) {
        err('missing-sentences', `${lessonId} ${c.char} 例句 ${(c.sentences ?? []).length} < 標桿 ${BENCHMARK.sentencesPerChar}`);
      }
      for (const s of c.sentences ?? []) {
        stats.sentences++;
        if (rubyText(s.ruby) !== s.text) err('sentence-ruby-mismatch', `${lessonId} ${c.char} 例句 ruby 不符：${s.text}`);
        if (!s.pic) err('missing-sentence-pic', `${lessonId} ${c.char} 例句缺 pic：${s.text}`);
        checkArt(lessonId, 'sentence', s.art);
        checkVoice(lessonId, 'sentence', s.text);
      }
      if (!c.say || !c.say.includes(c.char)) err('missing-say', `${lessonId} ${c.char} 缺 say 或未含本字`);
      checkVoice(lessonId, 'char', c.say);
      if (c.say && !SAY_EXCEPTIONS.has(c.say)) {
        const word = sayWord(c);
        if (!word) err('say-word-not-in-table', `${lessonId} ${c.char} 念法「${c.say}」沒有帶這個字詞表裡的詞`);
        else if (word[1]) {
          // 同一冊會一起考：讀音一樣的兩個字，帶的詞念起來也一樣就分不出來（主婦／囑咐）
          const key = `${lessonId.replace(/-l?\d+$/, '')} ${word[1]} ${word[1].split('.')[word[0].indexOf(c.char)]}`;
          const other = sayByReading.get(key);
          if (other && other.char !== c.char) err('say-same-sound', `${lessonId} ${c.char}「${word[0]}」和 ${other.lessonId} ${other.char}「${other.word}」念起來一樣`);
          else sayByReading.set(key, { lessonId, char: c.char, word: word[0] });
        }
      }
    }
    const grouped = (lesson.groups ?? []).flat();
    if ([...grouped].sort().join('') !== chars.map((c) => c.char).sort().join('')) {
      err('groups-mismatch', `${lessonId} groups 未恰好蓋住全部生字`);
    }
    if ((lesson.quizzes ?? []).length !== (lesson.groups ?? []).length) {
      err('quiz-group-count', `${lessonId} 測驗組數 ${(lesson.quizzes ?? []).length} 與 groups ${(lesson.groups ?? []).length} 不符`);
    }
    for (const [groupIndex, quiz] of (lesson.quizzes ?? []).entries()) {
      const count = (quiz.items ?? []).length;
      if (count < BENCHMARK.quizItemsPerGroup) {
        err('missing-quiz-items', `${lessonId} 測驗題數 ${count} < 標桿 ${BENCHMARK.quizItemsPerGroup}`);
      }
      for (const item of quiz.items ?? []) {
        stats.quizItems++;
        if ((item.options ?? []).length !== BENCHMARK.quizOptions) {
          err('quiz-options', `${lessonId} 測驗選項數 ${(item.options ?? []).length} != ${BENCHMARK.quizOptions}：${item.sentence}`);
        }
        if (new Set(item.options).size !== (item.options ?? []).length) {
          err('quiz-duplicate-options', `${lessonId} 測驗選項重複：${item.sentence}`);
        }
        if (!(item.options ?? []).includes(item.answer)) {
          err('quiz-answer-not-in-options', `${lessonId} 測驗答案不在選項：${item.sentence}`);
        }
        if (!Number.isInteger(item.blank) || item.blank < 0 || item.blank >= [...(item.sentence ?? '')].length) {
          err('quiz-blank-range', `${lessonId} 測驗 blank 超界：${item.sentence}`);
        }
        if (rubyText(item.ruby) !== item.sentence) {
          err('quiz-ruby-mismatch', `${lessonId} 測驗 ruby 不符：${item.sentence}`);
        }
        if (!item.pic) err('missing-quiz-pic', `${lessonId} 測驗缺 pic：${item.sentence}`);
        checkArt(lessonId, 'quiz', item.art);
        checkVoice(lessonId, 'quiz', item.sentence);
      }
    }
    const pages = lesson.story?.pages ?? [];
    stats.storyPages += pages.length;
    if (!lesson.story?.title) err('missing-story-title', `${lessonId} 缺故事標題`);
    if (pages.length < BENCHMARK.storyPages) {
      err('missing-story-pages', `${lessonId} 故事 ${pages.length} 頁 < 標桿 ${BENCHMARK.storyPages}`);
    }
    for (const page of pages) {
      if (rubyText(page.ruby) !== page.text) err('story-ruby-mismatch', `${lessonId} 故事 ruby 不符：${page.text}`);
      checkVoice(lessonId, 'story', page.text);
    }
    const cutPages = pages.flatMap((page, i) => (storyPageCut(page.text) ? [i + 1] : []));
    if (cutPages.length && !STORY_CUT_PENDING.has(lessonId)) {
      err('story-page-cut', `${lessonId} 故事第 ${cutPages.join('、')} 頁話沒講完就換頁`);
    }
    if (!cutPages.length && STORY_CUT_PENDING.has(lessonId)) {
      err('story-cut-pending-stale', `${lessonId} 故事已經沒有半句，請從 STORY_CUT_PENDING 拿掉`);
    }
    const storyArt = (artManifest?.entries ?? []).filter((e) => e.lesson === lessonId && e.kind === '故事圖');
    if (storyArt.length < pages.length) {
      err('missing-story-art', `${lessonId} 故事圖 ${storyArt.length} < 頁數 ${pages.length}`);
    }
  }

  /* ---- 進度（選填）：孤兒與不相容版本 ---- */
  if (progress) {
    if (progress.version !== 1 && progress.version !== 2) {
      err('incompatible-progress', `進度版本不相容：${progress.version}`);
    }
    for (const bucket of ['chars', 'dictation', 'quizStars', 'storyRead']) {
      for (const lessonId of Object.keys(progress[bucket] ?? {})) {
        if (!lessons[lessonId]) err('orphan-progress', `孤兒進度 ${bucket}:${lessonId}（課不存在）`);
      }
    }
  }

  return { errors, warnings, stats: { ...stats, readyLessons: readyCount, books: bookIds.size } };
}

function loadRepo(root) {
  const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
  const index = readJson('public/content/index.json');
  const lessons = {};
  for (const grade of index.grades) {
    for (const term of grade.terms ?? []) {
      for (const entry of term.lessons) {
        if (!entry.ready || !entry.file) continue;
        const path = join(root, 'public', entry.file);
        if (existsSync(path)) lessons[entry.id] = JSON.parse(readFileSync(path, 'utf8'));
      }
    }
  }
  return {
    index,
    lessons,
    books: readJson('data/expansion/books.json'),
    // manifest 分片存放（#219），additions 已併入分片、檢查時合併四片
    voiceManifest: loadVoiceManifest(root),
    allowedFallback: readJson('docs/voice/allowed-fallback.json'),
    artManifest: (() => { const m = readJson('docs/art/manifest.json');
      try { for (const x of ['a', 'b']) m.entries.push(...readJson(`docs/art/manifest-additions-222-${x}.json`)); } catch { /* 無分片 */ }
      return m; })(),
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const input = loadRepo(root);
  const progressArg = process.argv.indexOf('--progress');
  if (progressArg >= 0) input.progress = JSON.parse(readFileSync(process.argv[progressArg + 1], 'utf8'));
  const { errors, warnings, stats } = validateContent(input);
  console.log(`check:content 統計 ${JSON.stringify(stats)}`);
  for (const w of warnings) console.warn(`WARN [${w.code}] ${w.message}`);
  if (errors.length) {
    console.error(`check:content 失敗 ${errors.length} 項：`);
    for (const e of errors.slice(0, 50)) console.error(`  [${e.code}] ${e.message}`);
    process.exit(1);
  }
  console.log('check:content 通過（全數檢查，含語音／美術覆蓋與冊登錄表）');
}

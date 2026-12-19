// 看板 #210：來源對照檢查。data/expansion/nani-g1-source.json（教育部教育百科
// 生字詞彙表查證結果）與南一課檔逐筆一致：課次、課名、書寫/認讀分類、
// 順序、學期、語詞落點、注音/多音字（對 data/zhuyin-dict.json 逐筆）、
// index 條目、books.json 登錄。缺/多/錯字、缺語詞、注音錯一律失敗。
// 用法：node scripts/check-nani-source.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export function validateNaniSource({ source, lessons, index, books, zhuyinDict }) {
  const errors = [];
  const err = (m) => errors.push(m);
  const stats = { lessons: 0, write: 0, recognize: 0, occurrences: 0, words: 0, zhuyinChecked: 0 };
  const unique = new Set();
  const indexById = new Map();
  for (const grade of index?.grades ?? []) {
    for (const term of grade.terms ?? []) {
      for (const entry of term.lessons ?? []) indexById.set(entry.id, entry);
    }
  }
  for (const L of source.lessons) {
    stats.lessons++;
    stats.write += L.write.length;
    stats.recognize += L.recognize.length;
    stats.occurrences += L.write.length + L.recognize.length;
    for (const c of [...L.write, ...L.recognize]) unique.add(c);
    const lesson = lessons[L.id];
    if (!lesson) { err(`${L.id} 課檔不存在`); continue; }
    const expectTerm = L.semester === 'a' ? '上' : '下';
    if (lesson.term !== expectTerm) err(`${L.id} 學期 ${lesson.term} != ${expectTerm}`);
    if (lesson.lesson !== L.lessonNo) err(`${L.id} 課次 ${lesson.lesson} != ${L.lessonNo}`);
    const expectTitle = L.lesson.replace(/^第.+?課：/, '');
    if (lesson.title !== expectTitle) err(`${L.id} 課名 ${lesson.title} != ${expectTitle}`);
    const expect = [
      ...L.write.map((c) => [c, 'write']),
      ...L.recognize.map((c) => [c, 'recognize']),
    ];
    const actual = (lesson.chars ?? []).map((c) => [c.char, c.kind]);
    if (JSON.stringify(actual) !== JSON.stringify(expect)) {
      err(`${L.id} 生字/分類與來源不符：課檔 ${actual.map(([c, k]) => c + (k === 'recognize' ? '(認)' : '')).join('')} vs 來源 ${expect.map(([c, k]) => c + (k === 'recognize' ? '(認)' : '')).join('')}`);
    }
    // 語詞逐筆：教育百科該課語詞必須出現在課檔生字的詞彙池
    // （textbookWords/mainWord/moreWords/words），缺一詞失敗。
    const wordPool = new Set();
    for (const c of lesson.chars ?? []) {
      for (const w of c.textbookWords ?? []) wordPool.add(w);
      if (c.mainWord?.[0]) wordPool.add(c.mainWord[0]);
      for (const w of c.moreWords ?? []) wordPool.add(w[0]);
      for (const w of c.words ?? []) wordPool.add(w.w ?? w);
    }
    for (const w of L.words ?? []) {
      stats.words++;
      if (!wordPool.has(w)) err(`${L.id} 語詞「${w}」不在課檔詞彙池`);
    }
    // 注音逐筆：主讀音與多音字（otherReadings [注音,[例詞]] 格式）必須
    // 在注音字典該字讀音清單內，注音錯一律失敗。
    if (!zhuyinDict?.ZYT) err('缺注音字典，無法逐筆驗注音');
    else {
      for (const c of lesson.chars ?? []) {
        stats.zhuyinChecked++;
        const readings = zhuyinDict.ZYT[c.char];
        // 看板 #220：來源表逐字注音（#240）為準；字典缺字（臊/蜒/忐/忑）或
        // 讀音與來源不同（邋ㄌㄚ）時，以來源表核對，不以字典擋。
        const sourceZhuyin = L.zhuyin?.[c.char];
        if (sourceZhuyin) {
          if (c.zhuyin !== sourceZhuyin) err(`${L.id} ${c.char} 注音 ${c.zhuyin} != 來源表 ${sourceZhuyin}`);
          continue;
        }
        if (!readings) { err(`${L.id} ${c.char} 不在注音字典`); continue; }
        if (!readings.includes(c.zhuyin)) {
          err(`${L.id} ${c.char} 注音 ${c.zhuyin} 不在字典讀音 ${readings.join('/')}`);
        }
        for (const o of c.otherReadings ?? []) {
          const reading = Array.isArray(o) ? o[0] : String(o).split(',')[0];
          if (!readings.includes(reading)) {
            err(`${L.id} ${c.char} 多音字注音 ${reading} 不在字典讀音 ${readings.join('/')}`);
          }
          if (reading === c.zhuyin) err(`${L.id} ${c.char} 多音字與主讀音重複 ${reading}`);
        }
      }
    }
    const entry = indexById.get(L.id);
    if (!entry) err(`${L.id} index 無條目`);
    else {
      if (!entry.ready) err(`${L.id} index 未 ready`);
      if (entry.publisher !== 'nani') err(`${L.id} index publisher=${entry.publisher}`);
      if (entry.chars !== expect.map(([c]) => c).join('')) err(`${L.id} index chars 與來源不符`);
      if (entry.term !== expectTerm || entry.lesson !== L.lessonNo) err(`${L.id} index 學期/課次不符`);
    }
  }
  stats.uniqueChars = unique.size;
  // books.json 兩冊登錄與來源一致
  const grade = source.meta?.grade ?? source.grade ?? 1;
  for (const [bookId, semester] of [[`nani-g${grade}-a`, 'a'], [`nani-g${grade}-b`, 'b']]) {
    const book = (books?.books ?? []).find((b) => b.bookId === bookId);
    if (!book) { err(`books.json 缺 ${bookId}`); continue; }
    const bookLessons = source.lessons.filter((l) => l.semester === semester);
    const charCount = bookLessons.reduce((n, l) => n + l.write.length + l.recognize.length, 0);
    if (book.status !== 'live') err(`${bookId} status=${book.status} != live`);
    if (book.lessonCount !== bookLessons.length) err(`${bookId} lessonCount=${book.lessonCount} != ${bookLessons.length}`);
    if (book.charCount !== charCount) err(`${bookId} charCount=${book.charCount} != ${charCount}`);
    if (JSON.stringify(book.expectedLessonIds) !== JSON.stringify(bookLessons.map((l) => l.id))) {
      err(`${bookId} expectedLessonIds 與來源課次不符`);
    }
    const years = new Set(bookLessons.map((l) => l.schoolYear));
    if (years.size !== 1 || book.source?.schoolYear !== [...years][0]) {
      err(`${bookId} 學年度 ${book.source?.schoolYear} != 來源 ${[...years].join('/')}`);
    }
  }
  const version = (index?.versions ?? []).find((v) => v.id === 'n');
  if (!version?.open) err('index 南一版未 open');
  return { errors, stats };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
  // 看板 #220：南一一年級（#210）＋六年級（#220）來源逐筆檢查
  const sources = [readJson('data/expansion/nani-g1-source.json'), readJson('data/expansion/nani-g6-source.json')];
  const source = { lessons: sources.flatMap((s) => s.lessons) };
  const lessons = {};
  for (const L of source.lessons) {
    const path = join(root, 'public/content', `${L.id}.json`);
    if (existsSync(path)) lessons[L.id] = JSON.parse(readFileSync(path, 'utf8'));
  }
  const results = sources.map((src) => validateNaniSource({
    source: src, lessons,
    index: readJson('public/content/index.json'),
    books: readJson('data/expansion/books.json'),
    zhuyinDict: readJson('data/zhuyin-dict.json'),
  }));
  const errors = results.flatMap((r) => r.errors);
  const stats = results.map((r) => r.stats);
  console.log(`check:nani-source 統計 ${JSON.stringify(stats)}`);
  for (const L of source.lessons) {
    console.log(`  ${L.id} ${L.lesson} 書寫${L.write.length} 認讀${L.recognize.length} 語詞${(L.words ?? []).length}`);
  }
  if (errors.length) {
    console.error(`check:nani-source 失敗 ${errors.length} 項：`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log('check:nani-source 通過（來源對照逐筆一致）');
}

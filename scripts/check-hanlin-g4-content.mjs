// 看板 #285：翰林 4 年級內容資料檔全數檢查。
// data/expansion/hanlin-g4-source.json（#237 來源表）與 public/content/hanlin-g4-*.json
// 逐課逐字對帳：課名/課次/學期、書寫字順序、語詞落點、注音（對 data/zhuyin-dict.json）、
// 部首/筆畫/筆順、例句/測驗/故事/聽寫覆蓋、id 唯一。缺字/錯注音/重複 id 一律失敗。
// 用法：node scripts/check-hanlin-g4-content.mjs [--self-test]
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJsonShared } from './shared-data.mjs';

export function validateHanlinG4({ source, lessons, zhuyinDict }) {
  const errors = [];
  const err = (m) => errors.push(m);
  const stats = { lessons: 0, write: 0, recognize: 0, words: 0, sentences: 0, quizBank: 0, dictation: 0, stories: 0, zhuyinChecked: 0 };
  const ids = new Set();
  const dup = (id) => { if (ids.has(id)) err(`重複 id：${id}`); ids.add(id); };
  for (const L of source.lessons) {
    stats.lessons++; stats.write += L.write.length; stats.recognize += L.recognize.length;
    const lesson = lessons[L.id];
    if (!lesson) { err(`${L.id} 課檔不存在`); continue; }
    dup(L.id);
    const expectTerm = L.semester === 'a' ? '上' : '下';
    if (lesson.term !== expectTerm) err(`${L.id} 學期 ${lesson.term} != ${expectTerm}`);
    if (lesson.lesson !== L.lessonNo) err(`${L.id} 課次 ${lesson.lesson} != ${L.lessonNo}`);
    if (lesson.grade !== 4 || lesson.version !== '翰林') err(`${L.id} grade/version 不符`);
    const expectTitle = L.lesson.replace(/^第.+?課：/, '');
    if (lesson.title !== expectTitle) err(`${L.id} 課名 ${lesson.title} != ${expectTitle}`);
    const expect = [...L.write.map((c) => [c, 'write']), ...L.recognize.map((c) => [c, 'recognize'])];
    const actual = (lesson.chars ?? []).map((c) => [c.char, c.kind]);
    if (JSON.stringify(actual) !== JSON.stringify(expect)) err(`${L.id} 生字/分類與來源不符`);
    const wordPool = new Set(lesson.textbookWords ?? []);
    for (const c of lesson.chars ?? []) {
      for (const w of c.textbookWords ?? []) wordPool.add(w);
      if (c.mainWord?.[0]) wordPool.add(c.mainWord[0]);
      for (const w of c.moreWords ?? []) wordPool.add(w[0]);
      for (const w of c.words ?? []) wordPool.add(w.w ?? w);
      stats.zhuyinChecked++;
      const readings = zhuyinDict?.ZYT?.[c.char];
      if (!readings) err(`${L.id} ${c.char} 不在注音字典`);
      else if (!readings.includes(c.zhuyin)) err(`${L.id} ${c.char} 注音 ${c.zhuyin} 不在字典讀音 ${readings.join('/')}`);
      for (const o of c.otherReadings ?? []) {
        const r = Array.isArray(o) ? o[0] : String(o).split(',')[0];
        if (readings && !readings.includes(r)) err(`${L.id} ${c.char} 多音字注音 ${r} 不在字典`);
        if (r === c.zhuyin) err(`${L.id} ${c.char} 多音字與主讀音重複`);
      }
      if (!c.radical) err(`${L.id} ${c.char} 缺部首`);
      if (!Number.isInteger(c.strokeCount) || c.strokeCount <= 0) err(`${L.id} ${c.char} 筆畫數錯誤`);
      const strokes = c.hanziWriter?.strokes ?? [], medians = c.hanziWriter?.medians ?? [];
      if (!strokes.length) err(`${L.id} ${c.char} 缺筆順`);
      if (strokes.length !== medians.length) err(`${L.id} ${c.char} 筆順/medians 不符`);
      if (c.strokeCount !== strokes.length && !c.strokeNote) err(`${L.id} ${c.char} 筆畫與筆順不符且無 strokeNote`);
      if ((c.words ?? []).length < 2) err(`${L.id} ${c.char} 詞彙 <2`);
      for (const w of c.words ?? []) if (!w.w.includes(c.char)) err(`${L.id} ${c.char} 詞「${w.w}」未含本字`);
      if ((c.sentences ?? []).length < 1) err(`${L.id} ${c.char} 缺例句`);
      for (const s of c.sentences ?? []) { stats.sentences++; if (!s.text.includes(c.char)) err(`${L.id} ${c.char} 例句未含本字`); }
    }
    for (const w of L.words ?? []) { stats.words++; if (!wordPool.has(w)) err(`${L.id} 語詞「${w}」不在課檔詞彙池`); }
    if ((lesson.wordSentences ?? []).length !== (L.words ?? []).length) err(`${L.id} 語詞例句數不符`);
    const grouped = (lesson.groups ?? []).flat();
    if (grouped.join('') !== expect.map(([c]) => c).join('')) err(`${L.id} groups 未依序蓋住全部生字`);
    if ((lesson.quizzes ?? []).length !== (lesson.groups ?? []).length) err(`${L.id} 測驗組數不符`);
    for (const q of lesson.quizzes ?? []) {
      if ((q.items ?? []).length < 5) err(`${L.id} 測驗題數 <5`);
      for (const it of q.items ?? []) {
        if ((it.options ?? []).length !== 4) err(`${L.id} 測驗選項數 !=4`);
        if (!(it.options ?? []).includes(it.answer)) err(`${L.id} 測驗答案不在選項`);
      }
    }
    if (!lesson.story?.title || (lesson.story?.pages ?? []).length < 5) err(`${L.id} 故事缺標題或頁數 <5`);
    else stats.stories++;
    for (const q of lesson.quizBank ?? []) { stats.quizBank++; dup(q.id); }
    for (const d of lesson.dictation ?? []) { stats.dictation++; dup(d.id); if (!d.line.includes(d.target)) err(`${L.id} 聽寫 ${d.id} 未含 target`); }
    const expectQuiz = L.write.length + (L.words ?? []).length + 2;
    if ((lesson.quizBank ?? []).length !== expectQuiz) err(`${L.id} quizBank ${(lesson.quizBank ?? []).length} != ${expectQuiz}`);
    const expectDict = L.write.length + (L.words ?? []).length;
    if ((lesson.dictation ?? []).length !== expectDict) err(`${L.id} dictation ${(lesson.dictation ?? []).length} != ${expectDict}`);
  }
  const t = source.meta?.totals ?? {};
  if (t.lessons !== stats.lessons) err(`總課數 ${stats.lessons} != ${t.lessons}`);
  if (t.write !== stats.write) err(`書寫總數 ${stats.write} != ${t.write}`);
  if (t.words !== stats.words) err(`語詞總數 ${stats.words} != ${t.words}`);
  return { errors, stats };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const readJson = (rel) => readJsonShared(rel, root);
  const source = readJson('data/expansion/hanlin-g4-source.json');
  const lessons = {};
  for (const L of source.lessons) {
    const p = join(root, 'public/content', `${L.id}.json`);
    if (existsSync(p)) lessons[L.id] = JSON.parse(readFileSync(p, 'utf8'));
  }
  const input = { source, lessons, zhuyinDict: readJson('data/zhuyin-dict.json') };
  const { errors, stats } = validateHanlinG4(input);
  console.log(`check:hanlin-g4 統計 ${JSON.stringify(stats)}`);
  for (const L of source.lessons) console.log(`  ${L.id} ${L.lesson} 書寫${L.write.length} 認讀${L.recognize.length} 語詞${L.words.length}`);
  if (errors.length) { console.error(`check:hanlin-g4 失敗 ${errors.length} 項：`); for (const e of errors) console.error(`  ${e}`); process.exit(1); }
  console.log('check:hanlin-g4 通過（來源對照逐筆一致）');
  if (process.argv.includes('--self-test')) {
    const clone = () => JSON.parse(JSON.stringify(input));
    const cases = [
      ['故意缺一字', (x) => { x.lessons['hanlin-g4-a-l01'].chars.pop(); }],
      ['故意錯注音', (x) => { x.lessons['hanlin-g4-a-l01'].chars[0].zhuyin = 'ㄅㄅ'; }],
      ['故意重複 id', (x) => { x.lessons['hanlin-g4-a-l01'].quizBank[1].id = x.lessons['hanlin-g4-a-l01'].quizBank[0].id; }],
      ['故意缺語詞', (x) => { for (const c of x.lessons['hanlin-g4-a-l01'].chars) { c.textbookWords = []; c.mainWord = ['x']; c.moreWords = []; c.words = c.words.map((w) => ({ ...w, w: 'x' })); } }],
    ];
    let ok = true;
    for (const [name, mutate] of cases) {
      const x = clone(); mutate(x);
      const r = validateHanlinG4(x);
      console.log(`self-test ${name}：${r.errors.length ? '抓出（' + r.errors[0] + '）' : '未抓出！'}`);
      if (!r.errors.length) ok = false;
    }
    if (!ok) process.exit(1);
    console.log('check:hanlin-g4 self-test 通過（故意錯誤全數抓出）');
  }
}

// 看板 #284：翰林三年級來源對照檢查（#235 vs 課檔，逐筆；缺/錯字、錯注音、重複 id 失敗）。
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export function validateHanlinG3({ source, content, lessons }) {
  const errors = []; const err = (m) => errors.push(m);
  const stats = { lessons: 0, write: 0, recognize: 0, words: 0, quiz: 0, dictation: 0, stories: 0 };
  const ids = new Set();
  for (const q of content.quiz) { if (ids.has(q.id)) err(`測驗 id 重複 ${q.id}`); ids.add(q.id); }
  for (const x of content.storyDictation) { if (ids.has(x.id)) err(`故事聽寫 id 重複 ${x.id}`); ids.add(x.id); }
  for (const L of source.lessons) {
    stats.lessons++; stats.write += L.write.length; stats.recognize += L.recognize.length; stats.words += L.words.length;
    const lesson = lessons[L.id];
    if (!lesson) { err(`${L.id} 課檔不存在`); continue; }
    if (lesson.grade !== 3 || lesson.lesson !== L.lessonNo) err(`${L.id} 年級/課次不符`);
    if (lesson.term !== (L.semester === 'a' ? '上' : '下')) err(`${L.id} 學期不符`);
    const expect = [...L.write.map((c) => [c, 'write']), ...L.recognize.map((c) => [c, 'recognize'])];
    const actual = (lesson.chars ?? []).map((c) => [c.char, c.kind]);
    if (JSON.stringify(actual) !== JSON.stringify(expect)) err(`${L.id} 生字/分類與 #235 不符`);
    for (const c of lesson.chars ?? []) {
      if (c.zhuyin !== L.zhuyin[c.char]) err(`${L.id} ${c.char} 注音 ${c.zhuyin} != #235 ${L.zhuyin[c.char]}`);
      if (!c.radical || !c.strokeCount) err(`${L.id} ${c.char} 缺部首/筆畫`);
      if (c.kind === 'write' && !c.hanziWriter) err(`${L.id} ${c.char} 書寫字缺筆順`);
      if (c.kind === 'write' && !(c.sentences ?? []).length) err(`${L.id} ${c.char} 缺 #248 例句`);
    }
    if (JSON.stringify((lesson.words ?? []).map((w) => w.w)) !== JSON.stringify(L.words)) err(`${L.id} 語詞與 #235 不符`);
    // 看板 #398 退回修：題庫 674 題（ruby 空、聽寫無選項）原塞 quizzes 使測驗頁 crash；
    // 題庫移 quizBank 逐筆保留，quizzes 改 app 格式（逐字例句挖空）供畫面作答。
    const quizItems = lesson.quizBank ?? [];
    stats.quiz += quizItems.length;
    if ((lesson.quizzes ?? []).length !== (lesson.groups ?? []).length) err(`${L.id} 測驗組數與 groups 不符`);
    for (const q of lesson.quizzes ?? []) {
      if ((q.items ?? []).length !== 5) err(`${L.id} 測驗每組須 5 題`);
      for (const it of q.items ?? []) {
        if ((it.ruby ?? []).map((r) => r.c).join('') !== it.sentence) err(`${L.id} 測驗 ruby 與句不符：${it.sentence}`);
        if (it.ruby?.[it.blank]?.c !== it.answer) err(`${L.id} 測驗空格字不符：${it.sentence}`);
        if ((it.options ?? []).length !== 4 || new Set(it.options).size !== 4 || !it.options.includes(it.answer)) err(`${L.id} 測驗選項不符：${it.sentence}`);
      }
    }
    stats.dictation += (lesson.dictation ?? []).length;
    if ((lesson.dictation ?? []).length !== L.write.length + L.words.length) err(`${L.id} 聽寫條數不符`);
    if (!lesson.story?.text) err(`${L.id} 缺故事`); else stats.stories++;
    const qids = new Set(quizItems.map((q) => q.id));
    if (qids.size !== quizItems.length) err(`${L.id} 測驗 id 重複`);
  }
  if (stats.write !== 356 || stats.recognize !== 58 || stats.words !== 270) err(`總數不符 ${JSON.stringify(stats)}`);
  if (stats.quiz !== 674 || stats.dictation !== 626 || stats.stories !== 24) err(`匯入總數不符 ${JSON.stringify(stats)}`);
  return { errors, stats };
}
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
  const source = readJson('data/expansion/hanlin-g3-source.json');
  const lessons = {};
  for (const L of source.lessons) {
    const p = join(root, 'public/content', `${L.id}.json`);
    if (existsSync(p)) lessons[L.id] = JSON.parse(readFileSync(p, 'utf8'));
  }
  const { errors, stats } = validateHanlinG3({ source, content: readJson('data/expansion/hanlin-g3-content.json'), lessons });
  console.log(`check:hanlin-g3 統計 ${JSON.stringify(stats)}`);
  for (const L of source.lessons) console.log(`  ${L.id} ${L.lesson} 書寫${L.write.length} 認讀${L.recognize.length} 語詞${L.words.length}`);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('check:hanlin-g3 通過（#235 逐筆一致，#248/#260/#273 覆蓋每課）');
}

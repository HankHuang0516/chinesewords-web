// 看板 #218：南一 5 年級內容資料檔＋接線全數檢查。
// data/expansion/nani-g5-source.json（#238 已結案來源對照表）與
// public/content/nani-g5-{a,b}-lNN.json 逐筆一致：
// 課數/課名/學期、書寫/認讀分類與順序、注音與多音字、部首/筆畫（null 列統計
// 不算錯誤、非 null 須非空合理）、語詞落點、例句（#251 字句+詞句）/測驗
// （#263）/故事+聽寫（#276）覆蓋每課、全部 id 唯一。缺字/錯注音/重複 id
// 一律失敗，抽樣不算通過。
// 接線片：quizzes 已轉 app 格式（均衡分組每組>=5題、sentence/blank/options/ruby/art），
// #263 原題庫 790 題保留在 quizBank；glyph 照 hanzi-writer-data（428/428，礫部件組合+strokeNote）；index/books 只加本年級、資產已齊 open/live。
// 用法：node scripts/check-nani-g5-content.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJsonShared } from './shared-data.mjs';

const DROPPED_READINGS = JSON.parse(readFileSync(new URL('../data/other-readings.json', import.meta.url), 'utf8')).drop;

export function validateNaniG5Content({ source, lessons, index, books }) {
  const errors = [];
  const err = (m) => errors.push(m);
  const stats = {
    lessons: 0, write: 0, recognize: 0, occurrences: 0, words: 0,
    zhuyinChecked: 0, examples: 0, quizzes: 0, quizGroups: 0, quizBank: 0,
    stories: 0, dictation: 0, ids: 0, radicalNull: 0, rubyNull: 0,
    glyphCovered: 0, glyphMissing: 0, strokeMismatch: 0,
  };
  const unique = new Set();
  const seenIds = new Set();
  const regId = (id, where) => {
    stats.ids++;
    if (!id) { err(`${where} 缺 id`); return; }
    if (seenIds.has(id)) err(`id 重複 ${id}（${where}）`);
    seenIds.add(id);
  };
  const checkRuby = (ruby, text, where) => {
    if ((ruby ?? []).map((r) => r.c).join('') !== text) {
      err(`${where} ruby 與 text 不對齊`);
    }
    for (const r of ruby ?? []) if (r.z === null) stats.rubyNull++;
  };
  for (const L of source.lessons) {
    stats.lessons++;
    stats.write += L.write.length;
    stats.recognize += L.recognize.length;
    stats.occurrences += L.write.length + L.recognize.length;
    for (const c of [...L.write, ...L.recognize]) unique.add(c);
    const lesson = lessons[L.id];
    if (!lesson) { err(`${L.id} 課檔不存在`); continue; }
    if (lesson.id !== L.id) err(`${L.id} 課檔 id=${lesson.id}`);
    if (lesson.version !== '南一' || lesson.grade !== 5) {
      err(`${L.id} version/grade ${lesson.version}/${lesson.grade}`);
    }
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
    const grouped = (lesson.groups ?? []).flat();
    if (JSON.stringify(grouped) !== JSON.stringify(L.write)) {
      err(`${L.id} groups 未恰蓋全部書寫字`);
    }
    // 標桿 quizItemsPerGroup>=5：18字分6+6+6、14字分7+7
    const ng = Math.max(1, Math.round(L.write.length / 6));
    const sizes = Array.from({ length: ng }, (_, i) => Math.floor(L.write.length / ng) + (i < L.write.length % ng ? 1 : 0));
    const expectGroups = []; let gi0 = 0;
    for (const sz of sizes) { expectGroups.push(L.write.slice(gi0, gi0 + sz)); gi0 += sz; }
    if (JSON.stringify(lesson.groups ?? []) !== JSON.stringify(expectGroups)) {
      err(`${L.id} groups 不是書寫字均衡分組（每組>=5）`);
    }
    // 注音/多音字逐筆照來源表；部首/筆畫 null 列統計、非 null 須合理；例句覆蓋每字
    for (const c of lesson.chars ?? []) {
      stats.zhuyinChecked++;
      if (c.zhuyin !== L.zhuyin[c.char]) {
        err(`${L.id} ${c.char} 注音 ${c.zhuyin} != 來源 ${L.zhuyin[c.char]}`);
      }
      // 只比讀音：例詞另外補（data/other-readings.json 的 fill），小學用不到的讀音拿掉了（同檔 drop）
      const expectOther = (L.otherReadings[c.char] ?? []).filter((r) => !DROPPED_READINGS[c.char]?.includes(r));
      const actualOther = (c.otherReadings ?? []).map((o) => o[0]);
      if (JSON.stringify(actualOther) !== JSON.stringify(expectOther)) {
        err(`${L.id} ${c.char} 多音字 ${JSON.stringify(actualOther)} != 來源 ${JSON.stringify(expectOther)}`);
      }
      if (c.radical === null || c.strokeCount === null) {
        stats.radicalNull++;
      } else if (typeof c.radical !== 'string' || !c.radical
        || !Number.isInteger(c.strokeCount) || c.strokeCount <= 0) {
        err(`${L.id} ${c.char} 部首/筆畫不合理 ${c.radical}/${c.strokeCount}`);
      }
      if (c.hanziWriter === null) {
        stats.glyphMissing++;
        if (!c.strokeNote) err(`${L.id} ${c.char} 筆順缺但未註記`);
        if (c.strokeCheck) err(`${L.id} ${c.char} 筆順缺但 strokeCheck=true`);
      } else {
        stats.glyphCovered++;
        const strokes = c.hanziWriter.strokes ?? [];
        const medians = c.hanziWriter.medians ?? [];
        if (!strokes.length || strokes.length !== medians.length) {
          err(`${L.id} ${c.char} hanziWriter strokes/medians 不齊 ${strokes.length}/${medians.length}`);
        }
        if (!c.strokeCheck) err(`${L.id} ${c.char} 有 glyph 但 strokeCheck 非 true`);
        if (strokes.length !== c.strokeCount) {
          stats.strokeMismatch++;
          if (!c.strokeNote) err(`${L.id} ${c.char} 筆畫 ${c.strokeCount} 與筆順 ${strokes.length} 不同且無 strokeNote`);
        }
      }
      if (!c.sentences?.length) err(`${L.id} ${c.char} 缺字例句`);
      for (const s of c.sentences ?? []) {
        regId(s.id, `${L.id} 字例句`);
        stats.examples++;
        if (!s.text?.includes(c.char)) err(`${L.id} ${c.char} 例句未含本字`);
        if (!s.art) err(`${L.id} ${c.char} 例句缺 art 描述`);
        checkRuby(s.ruby, s.text, `${L.id} ${c.char} 例句`);
      }
      for (const w of c.words ?? []) checkRuby(w.ruby, w.w, `${L.id} ${c.char} 詞彙`);
      const expectTw = (L.words ?? []).filter((w) => w.includes(c.char));
      if (JSON.stringify(c.textbookWords ?? []) !== JSON.stringify(expectTw)) {
        err(`${L.id} ${c.char} textbookWords 與來源語詞落點不符`);
      }
    }
    // 語詞逐筆落點 + 詞例句覆蓋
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
    const exampleTargets = (lesson.examples ?? []).map((e) => e.target);
    if (JSON.stringify(exampleTargets) !== JSON.stringify(L.words)) {
      err(`${L.id} 詞例句 target 與來源語詞不符`);
    }
    for (const e of lesson.examples ?? []) {
      regId(e.id, `${L.id} 詞例句`);
      stats.examples++;
      if (!e.text?.includes(e.target)) err(`${L.id} 詞例句「${e.target}」未含目標詞`);
      checkRuby(e.ruby, e.text, `${L.id} 詞例句「${e.target}」`);
    }
    // 測驗 app 格式：每組一 quiz、每組字各1題（字句挖空）
    const byChar = new Map((lesson.chars ?? []).map((c) => [c.char, c]));
    if ((lesson.quizzes ?? []).length !== expectGroups.length) {
      err(`${L.id} 測驗組數 ${(lesson.quizzes ?? []).length} != groups ${expectGroups.length}`);
    }
    (lesson.quizzes ?? []).forEach((qz, gi) => {
      stats.quizGroups++;
      const group = expectGroups[gi] ?? [];
      if (JSON.stringify(qz.afterChars ?? []) !== JSON.stringify(group)) {
        err(`${L.id} 測驗第${gi + 1}組 afterChars != 組字`);
      }
      if ((qz.items ?? []).length !== group.length) {
        err(`${L.id} 測驗第${gi + 1}組題數 ${(qz.items ?? []).length} != 組字 ${group.length}`);
      }
      (qz.items ?? []).forEach((q, qi) => {
        stats.quizzes++;
        const ch = group[qi];
        if (q.answer !== ch) err(`${L.id} 測驗第${gi + 1}組第${qi + 1}題 answer ${q.answer} != ${ch}`);
        const sent = byChar.get(ch)?.sentences?.[0];
        if (q.sentence !== sent?.text) err(`${L.id} ${ch} 測驗 sentence != 字句`);
        if (q.ruby?.[q.blank]?.c !== ch) err(`${L.id} ${ch} 測驗 blank 位置不是本字`);
        if (JSON.stringify(q.ruby) !== JSON.stringify(sent?.ruby)) err(`${L.id} ${ch} 測驗 ruby != 字句 ruby`);
        if ((q.options ?? []).length !== 4 || new Set(q.options).size !== 4) {
          err(`${L.id} ${ch} 測驗 options 不是4個不重複`);
        }
        if ((q.options ?? []).filter((o) => o === q.answer).length !== 1) {
          err(`${L.id} ${ch} 測驗 answer 在 options 內不唯一`);
        }
        for (const o of q.options ?? []) {
          if (!L.write.includes(o)) err(`${L.id} ${ch} 測驗干擾項 ${o} 非同課書寫字`);
        }
        if (!q.art || q.art !== sent?.art) err(`${L.id} ${ch} 測驗 art != 字句 art`);
        checkRuby(q.ruby, q.sentence, `${L.id} ${ch} 測驗`);
      });
    });
    // quizBank：#263 原題庫保留（覆蓋書寫字+語詞+拼句、答案在選項內）
    const bank = lesson.quizBank ?? [];
    if (!bank.length) err(`${L.id} 缺 quizBank（#263 原題庫）`);
    for (const q of bank) {
      regId(q.id, `${L.id} quizBank`);
      stats.quizBank++;
      if (q.options?.length && !q.options.includes(q.answer)) {
        err(`${L.id} quizBank ${q.id} 答案不在選項內`);
      }
      if (!q.options?.length && q.answer !== q.target) {
        err(`${L.id} quizBank ${q.id} 聽寫題答案 != target`);
      }
    }
    // 故事（#276）：每課 1 篇，usedChars/usedWords 實際在 text 內
    if (!lesson.story?.text) err(`${L.id} 缺故事`);
    else {
      regId(lesson.story.id, `${L.id} 故事`);
      stats.stories++;
      for (const c of lesson.story.usedChars ?? []) {
        if (!lesson.story.text.includes(c)) err(`${L.id} 故事 usedChars「${c}」不在 text`);
      }
      for (const w of lesson.story.usedWords ?? []) {
        if (!lesson.story.text.includes(w)) err(`${L.id} 故事 usedWords「${w}」不在 text`);
      }
      const pageText = (lesson.story.pages ?? []).map((p) => p.text).join('');
      if (pageText !== lesson.story.text) err(`${L.id} 故事 pages 與 text 不符`);
      for (const p of lesson.story.pages ?? []) checkRuby(p.ruby, p.text, `${L.id} 故事頁`);
    }
    // 聽寫（#276）：target 逐課 = 書寫字 + 語詞，line 含 target
    const dictTargets = (lesson.dictation ?? []).map((d) => d.target);
    const expectDict = [...L.write, ...L.words];
    if (JSON.stringify(dictTargets) !== JSON.stringify(expectDict)) {
      err(`${L.id} 聽寫 target 與來源（書寫字+語詞）不符`);
    }
    for (const d of lesson.dictation ?? []) {
      regId(d.id, `${L.id} 聽寫`);
      stats.dictation++;
      if (!d.line?.includes(d.target)) err(`${L.id} 聽寫 ${d.id} line 未含 target`);
      if (L.zhuyin[d.target] && d.zhuyin !== L.zhuyin[d.target]) {
        err(`${L.id} 聽寫 ${d.id} 注音 ${d.zhuyin} != 來源 ${L.zhuyin[d.target]}`);
      }
    }
  }
  // index/books 本年級條目與課檔一致（資產已齊：open/ready 必須 true、status 必須 live）
  if (index) {
    const g5 = (index.grades ?? []).find((g) => g.grade === 5);
    if (!g5) err('index 缺 grade5');
    else {
      if (!g5.open) err('index grade5 資產已齊必須 open');
      const entries = (g5.terms ?? []).flatMap((t) => t.lessons ?? []);
      // grade5 可與其他出版社共存（#219 翰林5）：總數照全部條目重算，南一條目仍須 24 課
      if (g5.lessonCount !== entries.length) err(`index grade5 lessonCount ${g5.lessonCount} != 課條目 ${entries.length}`);
      const charTotal = entries.reduce((n, e) => n + [...(e.chars ?? '')].length, 0);
      if (g5.charCount !== charTotal) err(`index grade5 charCount ${g5.charCount} != 課條目字數 ${charTotal}`);
      const naniEntries = entries.filter((e) => e.publisher === 'nani');
      if (naniEntries.length !== 24) err(`index grade5 南一課條目 ${naniEntries.length} != 24`);
      for (const L of source.lessons) {
        const e = entries.find((x) => x.id === L.id);
        if (!e) { err(`index 缺 ${L.id}`); continue; }
        if (!e.ready) err(`index ${L.id} 資產已齊必須 ready`);
        if (e.publisher !== 'nani') err(`index ${L.id} publisher ${e.publisher} != nani`);
        if (e.file !== `content/${L.id}.json`) err(`index ${L.id} file ${e.file}`);
        if (e.chars !== L.write.join('')) err(`index ${L.id} chars 與來源書寫字不符`);
        if (e.lesson !== L.lessonNo || e.term !== (L.semester === 'a' ? '上' : '下')) {
          err(`index ${L.id} term/lesson 不符`);
        }
        if (e.title !== lessons[L.id]?.title) err(`index ${L.id} title 與課檔不符`);
      }
    }
  }
  if (books) {
    for (const sem of ['a', 'b']) {
      const b = (books.books ?? []).find((x) => x.bookId === `nani-g5-${sem}`);
      const ls = source.lessons.filter((L) => L.semester === sem);
      if (!b) { err(`books 缺 nani-g5-${sem}`); continue; }
      if (b.status !== 'live') err(`books nani-g5-${sem} 資產已齊必須 live`);
      if (b.lessonCount !== ls.length) err(`books nani-g5-${sem} lessonCount ${b.lessonCount} != ${ls.length}`);
      const cc = ls.reduce((n, L) => n + L.write.length, 0);
      if (b.charCount !== cc) err(`books nani-g5-${sem} charCount ${b.charCount} != ${cc}`);
      if (JSON.stringify(b.expectedLessonIds ?? []) !== JSON.stringify(ls.map((L) => L.id))) {
        err(`books nani-g5-${sem} expectedLessonIds 與來源課次不符`);
      }
      if (b.source?.status !== 'verified' || !b.source?.schoolYear || !b.source?.edition) {
        err(`books nani-g5-${sem} source 未 verified/缺學年度版次`);
      }
    }
  }
  stats.uniqueChars = unique.size;
  const totals = source.meta?.totals ?? {};
  for (const k of ['lessons', 'write', 'recognize', 'occurrences', 'uniqueChars', 'words']) {
    if (totals[k] !== stats[k]) err(`總數 ${k} 重算 ${stats[k]} != 來源表 ${totals[k]}`);
  }
  return { errors, stats };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const readJson = (rel) => readJsonShared(rel, root);
  const source = readJson('data/expansion/nani-g5-source.json');
  const lessons = {};
  for (const L of source.lessons) {
    const path = join(root, 'public/content', `${L.id}.json`);
    if (existsSync(path)) lessons[L.id] = JSON.parse(readFileSync(path, 'utf8'));
  }
  const { errors, stats } = validateNaniG5Content({
    source, lessons,
    index: readJson('public/content/index.json'),
    books: readJson('data/expansion/books.json'),
  });
  console.log(`check:nani-g5-content 統計 ${JSON.stringify(stats)}`);
  for (const L of source.lessons) {
    const lesson = lessons[L.id];
    console.log(`  ${L.id} ${L.lesson} 書寫${L.write.length} 認讀${L.recognize.length} 語詞${(L.words ?? []).length}`
      + ` 例句${(lesson?.chars ?? []).reduce((n, c) => n + (c.sentences?.length ?? 0), 0) + (lesson?.examples?.length ?? 0)}`
      + ` 測驗${(lesson?.quizzes ?? []).reduce((n, q) => n + (q.items?.length ?? 0), 0)}/題庫${lesson?.quizBank?.length ?? 0}`
      + ` 聽寫${lesson?.dictation?.length ?? 0}`);
  }
  if (errors.length) {
    console.error(`check:nani-g5-content 失敗 ${errors.length} 項：`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log('check:nani-g5-content 通過（來源對照逐筆一致）');
}

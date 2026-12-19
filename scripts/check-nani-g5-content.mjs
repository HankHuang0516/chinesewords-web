// 看板 #218 第一片：南一 5 年級內容資料檔全數檢查。
// data/expansion/nani-g5-source.json（#238 已結案來源對照表）與
// public/content/nani-g5-{a,b}-lNN.json 逐筆一致：
// 課數/課名/學期、書寫/認讀分類與順序、注音與多音字、部首/筆畫（null 列統計
// 不算錯誤、非 null 須非空合理）、語詞落點、例句（#251 字句+詞句）/測驗
// （#263）/故事+聽寫（#276）覆蓋每課、全部 id 唯一。缺字/錯注音/重複 id
// 一律失敗，抽樣不算通過。
// 本片未接共用 index/catalog/UI；筆順軌跡缺 424 字（#267）以
// hanziWriter null + strokeNote 明列，母卡整合時補 glyph。
// 用法：node scripts/check-nani-g5-content.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export function validateNaniG5Content({ source, lessons }) {
  const errors = [];
  const err = (m) => errors.push(m);
  const stats = {
    lessons: 0, write: 0, recognize: 0, occurrences: 0, words: 0,
    zhuyinChecked: 0, examples: 0, quizzes: 0, stories: 0, dictation: 0, ids: 0,
    radicalNull: 0, rubyNull: 0,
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
    for (const g of lesson.groups ?? []) {
      if (g.length < 4 || g.length > 5) err(`${L.id} groups 組大小 ${g.length} 不在 4-5`);
    }
    // 注音/多音字逐筆照來源表；部首/筆畫 null 列統計、非 null 須合理；例句覆蓋每字
    for (const c of lesson.chars ?? []) {
      stats.zhuyinChecked++;
      if (c.zhuyin !== L.zhuyin[c.char]) {
        err(`${L.id} ${c.char} 注音 ${c.zhuyin} != 來源 ${L.zhuyin[c.char]}`);
      }
      const expectOther = (L.otherReadings[c.char] ?? []).map((r) => [r, []]);
      if (JSON.stringify(c.otherReadings ?? []) !== JSON.stringify(expectOther)) {
        err(`${L.id} ${c.char} 多音字 ${JSON.stringify(c.otherReadings)} != 來源 ${JSON.stringify(expectOther)}`);
      }
      if (c.radical === null || c.strokeCount === null) {
        stats.radicalNull++;
      } else if (typeof c.radical !== 'string' || !c.radical
        || !Number.isInteger(c.strokeCount) || c.strokeCount <= 0) {
        err(`${L.id} ${c.char} 部首/筆畫不合理 ${c.radical}/${c.strokeCount}`);
      }
      if (c.hanziWriter === null && !c.strokeNote) err(`${L.id} ${c.char} 筆順缺但未註記`);
      if (!c.sentences?.length) err(`${L.id} ${c.char} 缺字例句`);
      for (const s of c.sentences ?? []) {
        regId(s.id, `${L.id} 字例句`);
        stats.examples++;
        if (!s.text?.includes(c.char)) err(`${L.id} ${c.char} 例句未含本字`);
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
    // 測驗（#263）：覆蓋每課、afterChars=全課書寫字、答案在選項內
    // （聽寫題 options 空、答案=target）
    for (const qz of lesson.quizzes ?? []) {
      if (JSON.stringify(qz.afterChars ?? []) !== JSON.stringify(L.write)) {
        err(`${L.id} 測驗 afterChars != 全課書寫字`);
      }
    }
    const items = (lesson.quizzes ?? []).flatMap((q) => q.items ?? []);
    if (!items.length) err(`${L.id} 缺測驗題`);
    for (const q of items) {
      regId(q.id, `${L.id} 測驗`);
      stats.quizzes++;
      if (q.options?.length && !q.options.includes(q.answer)) {
        err(`${L.id} 測驗 ${q.id} 答案不在選項內`);
      }
      if (!q.options?.length && q.answer !== q.target) {
        err(`${L.id} 測驗 ${q.id} 聽寫題答案 != target`);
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
  const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
  const source = readJson('data/expansion/nani-g5-source.json');
  const lessons = {};
  for (const L of source.lessons) {
    const path = join(root, 'public/content', `${L.id}.json`);
    if (existsSync(path)) lessons[L.id] = JSON.parse(readFileSync(path, 'utf8'));
  }
  const { errors, stats } = validateNaniG5Content({ source, lessons });
  console.log(`check:nani-g5-content 統計 ${JSON.stringify(stats)}`);
  for (const L of source.lessons) {
    const lesson = lessons[L.id];
    console.log(`  ${L.id} ${L.lesson} 書寫${L.write.length} 認讀${L.recognize.length} 語詞${(L.words ?? []).length}`
      + ` 例句${(lesson?.chars ?? []).reduce((n, c) => n + (c.sentences?.length ?? 0), 0) + (lesson?.examples?.length ?? 0)}`
      + ` 測驗${(lesson?.quizzes ?? []).reduce((n, q) => n + (q.items?.length ?? 0), 0)}`
      + ` 聽寫${lesson?.dictation?.length ?? 0}`);
  }
  if (errors.length) {
    console.error(`check:nani-g5-content 失敗 ${errors.length} 項：`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log('check:nani-g5-content 通過（來源對照逐筆一致）');
}

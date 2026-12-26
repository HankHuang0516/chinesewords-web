// 看板 #286：翰林 5 年級內容資料檔全數檢查。
// data/expansion/hanlin-g5-source.json（#239 已結案來源對照表，含哏ㄍㄣˊ與
// 多音 48 處修正）與 public/content/hanlin-g5-{a,b}-lNN.json 逐筆一致：
// 課數/課名/學期、書寫/認讀分類與順序、注音與多音字、部首/筆畫非空、
// 語詞落點、例句（#252 字句+詞句）/測驗（#264）/故事+聽寫（#277）覆蓋每課、
// 全部 id 唯一。缺字/錯注音/重複 id 一律失敗，抽樣不算通過。
// 本片未接共用 index/catalog/UI（#219 第一批已補齊：筆順 440 字全有
// hanziWriter、每字 ≥2 詞、例句 pic/art、測驗轉已整合課形狀 95 組 826 題；
// 筆順筆數與字典不符者 strokeCheck=false + strokeNote 明寫實際筆數）。
// 用法：node scripts/check-hanlin-g5-content.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DROPPED_READINGS = JSON.parse(readFileSync(new URL('../data/other-readings.json', import.meta.url), 'utf8')).drop;

export function validateHanlinG5Content({ source, lessons }) {
  const errors = [];
  const err = (m) => errors.push(m);
  const stats = {
    lessons: 0, write: 0, recognize: 0, occurrences: 0, words: 0,
    zhuyinChecked: 0, examples: 0, quizzes: 0, stories: 0, dictation: 0, ids: 0,
  };
  const unique = new Set();
  const seenIds = new Set();
  const regId = (id, where) => {
    stats.ids++;
    if (!id) { err(`${where} 缺 id`); return; }
    if (seenIds.has(id)) err(`id 重複 ${id}（${where}）`);
    seenIds.add(id);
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
    // 注音/多音字逐筆照來源表；部首/筆畫非空；例句覆蓋每字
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
      if (!c.radical || !(c.strokeCount > 0)) err(`${L.id} ${c.char} 部首/筆畫缺`);
      const strokes = c.hanziWriter?.strokes ?? [];
      const medians = c.hanziWriter?.medians ?? [];
      if (!strokes.length) err(`${L.id} ${c.char} 筆順缺`);
      if (strokes.length !== medians.length) err(`${L.id} ${c.char} 筆順/medians 數不符`);
      if (c.strokeCheck !== (strokes.length === c.strokeCount)) {
        err(`${L.id} ${c.char} strokeCheck 與筆數不符`);
      }
      if (!c.strokeCheck && !c.strokeNote) err(`${L.id} ${c.char} 筆數不符但未註記`);
      if ((c.words ?? []).length < 2) err(`${L.id} ${c.char} 詞彙 < 2`);
      for (const w of c.words ?? []) {
        if (!w.w?.includes(c.char)) err(`${L.id} ${c.char} 詞「${w.w}」未含本字`);
        if ((w.ruby ?? []).map((r) => r.c).join('') !== w.w) err(`${L.id} ${c.char} 詞「${w.w}」ruby 不符`);
        // 詞彙義多音（和煦ㄒㄩˋ、煞車ㄕㄚ）須在 otherReadings 申報才放行，
        // 未申報的讀音仍擋下（#829 教育部辭典覆寫表依據）。
        const declared = new Set([c.zhuyin, ...(c.otherReadings ?? []).map((o) => o[0])]);
        if (!declared.has(w.ruby?.[w.w.indexOf(c.char)]?.z)) {
          err(`${L.id} ${c.char} 詞「${w.w}」本字讀音 != 本課注音/已申報多音`);
        }
      }
      if ((c.moreWords ?? []).length !== (c.words ?? []).length - 1) {
        err(`${L.id} ${c.char} moreWords 未同步`);
      }
      if (!c.sentences?.length) err(`${L.id} ${c.char} 缺字例句`);
      for (const s of c.sentences ?? []) {
        regId(s.id, `${L.id} 字例句`);
        stats.examples++;
        if (!s.text?.includes(c.char)) err(`${L.id} ${c.char} 例句未含本字`);
        if ((s.ruby ?? []).map((r) => r.c).join('') !== s.text) err(`${L.id} ${c.char} 例句 ruby 與 text 不對齊`);
        if (!s.pic || !s.art) err(`${L.id} ${c.char} 例句缺 pic/art`);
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
    }
    // 測驗（#264 題意、#219 重組）：每 group 一組、afterChars=該組字、
    // 每組 ≥5 題、每題 sentence/blank/answer/options(4 不重複含答案)/ruby/pic/art
    if ((lesson.quizzes ?? []).length !== (lesson.groups ?? []).length) {
      err(`${L.id} 測驗組數 != groups 數`);
    }
    (lesson.quizzes ?? []).forEach((q, gi) => {
      if (JSON.stringify(q.afterChars) !== JSON.stringify(lesson.groups[gi])) {
        err(`${L.id} 測驗第 ${gi + 1} 組 afterChars != groups`);
      }
      if ((q.items ?? []).length < 5) err(`${L.id} 測驗第 ${gi + 1} 組題數 < 5`);
    });
    const items = (lesson.quizzes ?? []).flatMap((q) => q.items ?? []);
    if (!items.length) err(`${L.id} 缺測驗題`);
    for (const q of items) {
      regId(q.id, `${L.id} 測驗`);
      stats.quizzes++;
      if ((q.options ?? []).length !== 4 || new Set(q.options).size !== 4) {
        err(`${L.id} 測驗 ${q.id} 選項不是 4 個不重複`);
      }
      if (!q.options?.includes(q.answer)) err(`${L.id} 測驗 ${q.id} 答案不在選項內`);
      if (q.sentence?.[q.blank] !== q.answer) err(`${L.id} 測驗 ${q.id} blank 字 != answer`);
      if ((q.ruby ?? []).map((r) => r.c).join('') !== q.sentence) {
        err(`${L.id} 測驗 ${q.id} ruby 與 sentence 不對齊`);
      }
      if (!q.pic || !q.art) err(`${L.id} 測驗 ${q.id} 缺 pic/art`);
      // #834：題幹寫排句、選項卻是單字＝題型對不上，一律擋下。
      if (q.stem?.includes('排成正確的句子') && (q.options ?? []).every((o) => [...o].length === 1)) {
        err(`${L.id} 測驗 ${q.id} 題幹排句但選項全單字（#834）`);
      }
      if (q.type === '拼句' && q.id.endsWith('S02')) {
        const expectStem = `選出正確的字填入空格：${q.sentence.slice(0, q.blank)}＿${q.sentence.slice(q.blank + 1)}。`;
        if (q.stem !== expectStem) err(`${L.id} 測驗 ${q.id} stem 不是填空式：${q.stem}`);
      }
    }
    // 故事（#277）：每課 1 篇，usedChars/usedWords 實際在 text 內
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
    }
    // 聽寫（#277）：target 逐課 = 書寫字 + 語詞，line 含 target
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
  const source = readJson('data/expansion/hanlin-g5-source.json');
  const lessons = {};
  for (const L of source.lessons) {
    const path = join(root, 'public/content', `${L.id}.json`);
    if (existsSync(path)) lessons[L.id] = JSON.parse(readFileSync(path, 'utf8'));
  }
  const { errors, stats } = validateHanlinG5Content({ source, lessons });
  console.log(`check:hanlin-g5-content 統計 ${JSON.stringify(stats)}`);
  for (const L of source.lessons) {
    console.log(`  ${L.id} ${L.lesson} 書寫${L.write.length} 認讀${L.recognize.length} 語詞${(L.words ?? []).length}`);
  }
  if (errors.length) {
    console.error(`check:hanlin-g5-content 失敗 ${errors.length} 項：`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log('check:hanlin-g5-content 通過（來源對照逐筆一致）');
}

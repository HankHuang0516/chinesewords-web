// 看板 #283：翰林二年級內容資料檔全數檢查。
// data/expansion/hanlin-g2-source.json（#233 來源對照）與
// data/expansion/hanlin-g2/*.json（例句 #246／測驗 #258／故事＋聽寫 #271／
// 部首筆畫 #268＋教育部簡編本）逐筆一致：課次、課名、書寫/認讀分類與順序、
// 語詞、注音（對 data/zhuyin-dict.json）、部首/筆畫、例句/測驗/故事覆蓋、
// id 唯一。缺/多/錯字、錯注音、重複 id 一律失敗，抽樣不算過。
// 本片未接 UI/index（母卡 #213 整合時再接），筆順軌跡待補照 #268 明列。
// 用法：node scripts/check-hanlin-g2-content.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJsonShared } from './shared-data.mjs';

// 注音字典（data/zhuyin-dict.json ZYT）未收、但 #233 來源表照教育部
// 《國語小字典》記錄的讀音，逐筆列明，不放寬其他字。
const ZHUYIN_EXCEPTIONS = { '粄': ['ㄅㄢˇ'], '當': ['ㄉㄤˇ'] };

export function validateHanlinG2({ source, lessons, zhuyinDict }) {
  const errors = [];
  const err = (m) => errors.push(m);
  const stats = {
    lessons: 0, write: 0, recognize: 0, occurrences: 0, words: 0,
    sentences: 0, quizzes: 0, stories: 0, dictation: 0, zhuyinChecked: 0,
  };
  const unique = new Set();
  const quizIds = new Set();
  for (const L of source.lessons) {
    stats.lessons++;
    stats.write += L.write.length;
    stats.recognize += L.recognize.length;
    stats.occurrences += L.write.length + L.recognize.length;
    stats.words += L.words.length;
    for (const c of [...L.write, ...L.recognize]) unique.add(c);
    const lesson = lessons[L.id];
    if (!lesson) { err(`${L.id} 內容檔不存在`); continue; }
    const expectTerm = L.semester === 'a' ? '上' : '下';
    if (lesson.term !== expectTerm) err(`${L.id} 學期 ${lesson.term} != ${expectTerm}`);
    if (lesson.lesson !== L.lessonNo) err(`${L.id} 課次 ${lesson.lesson} != ${L.lessonNo}`);
    const expectTitle = L.lesson.replace(/^第.+?課：/, '');
    if (lesson.title !== expectTitle) err(`${L.id} 課名 ${lesson.title} != ${expectTitle}`);
    // 生字/分類/順序與來源一致；來源重複筆（下02認讀「滾」×2）內容檔去重 1 筆。
    const expect = [];
    const seenExpect = new Set();
    for (const [c, kind] of [
      ...L.write.map((c) => [c, 'write']),
      ...L.recognize.map((c) => [c, 'recognize']),
    ]) {
      if (seenExpect.has(c)) continue;
      seenExpect.add(c);
      expect.push([c, kind]);
    }
    const actual = (lesson.chars ?? []).map((c) => [c.char, c.kind]);
    if (JSON.stringify(actual) !== JSON.stringify(expect)) {
      err(`${L.id} 生字/分類與來源不符：內容檔 ${actual.map(([c, k]) => c + (k === 'recognize' ? '(認)' : '')).join('')} vs 來源 ${expect.map(([c, k]) => c + (k === 'recognize' ? '(認)' : '')).join('')}`);
    }
    const charIds = new Set();
    for (const c of lesson.chars ?? []) {
      const occId = `${L.id}:${c.char}`;
      if (charIds.has(occId)) err(`${L.id} 重複 occurrence id ${occId}`);
      charIds.add(occId);
      if (!c.radical) err(`${L.id} ${c.char} 缺部首`);
      if (!Number.isInteger(c.strokeCount) || c.strokeCount <= 0) err(`${L.id} ${c.char} 筆畫數錯誤`);
      if (!c.zhuyin) err(`${L.id} ${c.char} 缺注音`);
      if (c.kind === 'write') {
        if (!c.sentences?.length) err(`${L.id} ${c.char} 缺例句（#246）`);
        else stats.sentences += c.sentences.length;
        if (!c.dictation?.length) err(`${L.id} ${c.char} 缺聽寫（#271）`);
        else stats.dictation += c.dictation.length;
      }
      if (!zhuyinDict?.ZYT) err('缺注音字典，無法逐筆驗注音');
      else {
        stats.zhuyinChecked++;
        const readings = [...(zhuyinDict.ZYT[c.char] ?? []), ...(ZHUYIN_EXCEPTIONS[c.char] ?? [])];
        if (!readings.length) err(`${L.id} ${c.char} 不在注音字典`);
        else {
          if (!readings.includes(c.zhuyin)) err(`${L.id} ${c.char} 注音 ${c.zhuyin} 不在字典讀音 ${readings.join('/')}`);
          for (const o of c.otherReadings ?? []) {
            const reading = Array.isArray(o) ? o[0] : String(o).split(',')[0];
            if (!readings.includes(reading)) err(`${L.id} ${c.char} 多音字注音 ${reading} 不在字典讀音 ${readings.join('/')}`);
            if (reading === c.zhuyin) err(`${L.id} ${c.char} 多音字與主讀音重複 ${reading}`);
          }
        }
      }
    }
    // 語詞逐筆與來源一致，例句/聽寫覆蓋
    const actualWords = (lesson.words ?? []).map((w) => w.w);
    if (JSON.stringify(actualWords) !== JSON.stringify(L.words)) {
      err(`${L.id} 語詞與來源不符：${actualWords.join('、')} vs ${L.words.join('、')}`);
    }
    for (const w of lesson.words ?? []) {
      if (!w.sentence) err(`${L.id} 語詞「${w.w}」缺例句（#246）`);
      else stats.sentences++;
      if (!w.dictation?.length) err(`${L.id} 語詞「${w.w}」缺聽寫（#271）`);
      else stats.dictation += w.dictation.length;
    }
    // 測驗（#258）：id 全域唯一、答案唯一且在選項內
    for (const q of lesson.quizzes ?? []) {
      stats.quizzes++;
      if (quizIds.has(q.id)) err(`重複測驗 id ${q.id}`);
      quizIds.add(q.id);
      if (q.options?.length) {
        if (!q.options.includes(q.answer)) err(`${L.id} 測驗 ${q.id} 答案不在選項內`);
        if (new Set(q.options).size !== q.options.length) err(`${L.id} 測驗 ${q.id} 選項重複`);
        if (q.options.filter((o) => o === q.answer).length !== 1) err(`${L.id} 測驗 ${q.id} 答案不唯一`);
      }
    }
    if (!(lesson.quizzes ?? []).length) err(`${L.id} 缺測驗（#258）`);
    // 故事（#271）：每課 1 篇，usedChars 為本課書寫字子集
    if (!lesson.story?.text) err(`${L.id} 缺故事（#271）`);
    else {
      stats.stories++;
      for (const c of lesson.story.usedChars ?? []) {
        if (!L.write.includes(c)) err(`${L.id} 故事 usedChars「${c}」非本課書寫字`);
        if (!lesson.story.text.includes(c)) err(`${L.id} 故事 usedChars「${c}」未出現在故事文字`);
      }
    }
  }
  stats.uniqueChars = unique.size;
  const t = source.meta?.totals ?? {};
  for (const [k, v] of Object.entries(t)) {
    if (stats[k] !== v) err(`總數對帳 ${k} ${stats[k]} != 來源表 ${v}`);
  }
  return { errors, stats };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const readJson = (rel) => readJsonShared(rel, root);
  const source = readJson('data/expansion/hanlin-g2-source.json');
  const lessons = {};
  for (const L of source.lessons) {
    const path = join(root, 'data/expansion/hanlin-g2', `${L.id}.json`);
    if (existsSync(path)) lessons[L.id] = JSON.parse(readFileSync(path, 'utf8'));
  }
  const { errors, stats } = validateHanlinG2({
    source, lessons, zhuyinDict: readJson('data/zhuyin-dict.json'),
  });
  console.log(`check:hanlin-g2-content 統計 ${JSON.stringify(stats)}`);
  for (const L of source.lessons) {
    console.log(`  ${L.id} ${L.lesson} 書寫${L.write.length} 認讀${L.recognize.length} 語詞${L.words.length}`);
  }
  if (errors.length) {
    console.error(`check:hanlin-g2-content 失敗 ${errors.length} 項：`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log('check:hanlin-g2-content 通過（來源對照逐筆一致）');
}

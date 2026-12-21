// 看板 #636 全數檢查：24 冊例句/聽寫/缺注音逐冊對帳，未解釋 0。
// 基準：data/expansion/*-source.json 書寫字 4419 + 語詞 2914 = 7333。
// 例句 = 字例句（chars[].sentences，書寫字每字 1 句計）+ 語詞例句
//   （翰林3 words[].sentence / 翰林4 wordSentences / 翰林5・南一5 examples /
//    翰林6 wordExamples / 其餘 14 冊 examples）。
// 聽寫 = dictation[]，每課應 = 書寫字 + 語詞，target 逐筆對 source。
// 缺注音 = dictation[].zhuyin 空值，必須 0。
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const books = [];
for (const pub of ['hanlin', 'nani']) for (let g = 1; g <= 6; g++) books.push(`${pub}-g${g}`);

let errors = 0;
const err = (m) => { errors++; console.error('FAIL', m); };
const tot = { write: 0, words: 0, charSent: 0, wordSent: 0, dictation: 0, dictNoZhuyin: 0 };

for (const book of books) {
  const source = JSON.parse(readFileSync(join(root, `data/expansion/${book}-source.json`), 'utf8'));
  const b = { write: 0, words: 0, charSent: 0, wordSent: 0, dictation: 0, dictNoZhuyin: 0 };
  for (const src of source.lessons) {
    const path = join(root, `public/content/${src.id}.json`);
    if (!existsSync(path)) { err(`${src.id} 課檔不存在`); continue; }
    const lesson = JSON.parse(readFileSync(path, 'utf8'));
    const write = src.write ?? [];
    const words = src.words ?? [];
    b.write += write.length; b.words += words.length;

    const charMap = new Map(lesson.chars.map((c) => [c.char, c]));
    for (const ch of write) {
      const c = charMap.get(ch);
      if (!c?.sentences?.length) err(`${src.id} 書寫字 ${ch} 缺字例句`);
      else b.charSent++;
    }

    const wordExamples = [
      ...(lesson.examples ?? []).map((e) => [e.target, e.text]),
      ...(lesson.wordExamples ?? []).map((e) => [e.word, e.text]),
      ...(lesson.wordSentences ?? []).map((e) => [e.word, e.text]),
      ...(lesson.words ?? []).filter((w) => typeof w === 'object').map((w) => [w.w, w.sentence]),
    ];
    const exMap = new Map(wordExamples);
    if (exMap.size !== wordExamples.length) err(`${src.id} 語詞例句 target 重複`);
    for (const w of words) {
      const text = exMap.get(w);
      if (!text) err(`${src.id} 語詞 ${w} 缺例句`);
      else if (!text.includes(w)) err(`${src.id} 語詞 ${w} 例句未含語詞：${text}`);
      else b.wordSent++;
    }
    for (const target of exMap.keys()) if (!words.includes(target)) err(`${src.id} 例句 target ${target} 不在語詞表`);

    const dictation = lesson.dictation ?? [];
    const targets = dictation.map((d) => d.target);
    const expected = [...write, ...words];
    if (targets.length !== expected.length) err(`${src.id} 聽寫 ${targets.length} != 書寫字+語詞 ${expected.length}`);
    const targetSet = new Set(targets);
    for (const t of expected) if (!targetSet.has(t)) err(`${src.id} 聽寫缺 target ${t}`);
    for (const d of dictation) {
      if (!d.line?.includes(d.target)) err(`${src.id} 聽寫 ${d.target} line 未含 target`);
      if (!d.zhuyin) { b.dictNoZhuyin++; err(`${src.id} 聽寫 ${d.target} 缺注音`); }
    }
    b.dictation += dictation.length;
  }
  for (const k of Object.keys(tot)) tot[k] += b[k];
  console.log(`${book} 書寫字${b.write} 語詞${b.words} 字例句${b.charSent} 語詞例句${b.wordSent} 聽寫${b.dictation} 缺注音${b.dictNoZhuyin}`);
}
const baseline = tot.write + tot.words;
const examples = tot.charSent + tot.wordSent;
console.log(`TOTAL 基準${baseline}（書寫字${tot.write}+語詞${tot.words}）例句${examples} 差${examples - baseline} 聽寫${tot.dictation} 差${tot.dictation - baseline} 缺注音${tot.dictNoZhuyin}`);
console.log(`三口徑：總缺${baseline - tot.dictation} 語詞缺${tot.words - tot.wordSent} 書寫字缺${tot.write - tot.charSent}`);
if (baseline !== 7333) err(`基準 ${baseline} != 7333`);
if (examples !== baseline) err(`例句 ${examples} != 基準 ${baseline}`);
if (tot.dictation !== baseline) err(`聽寫 ${tot.dictation} != 基準 ${baseline}`);
if (tot.dictNoZhuyin !== 0) err(`缺注音 ${tot.dictNoZhuyin} != 0`);
if (errors) { console.error(`check-board636 FAIL errors=${errors}`); process.exit(1); }
console.log('check-board636 PASS 未解釋0');

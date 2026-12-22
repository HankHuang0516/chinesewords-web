// 看板 #837：照 docs/words/board837-replacements.csv 把切碎/配錯/重複的拼詞換成真的詞。
// 用法：node scripts/apply-word-cards.mjs [--check]
//   預設：改 public/content/<課>.json 的 words（並同步 mainWord/moreWords/textbookWords
//         裡同一個舊詞），再重跑 search-words 索引。改超過 20 個檔時由 Mac 產生（卡上規則）。
//   --check：只驗清單與現況對得上（舊詞或新詞擇一存在），不寫檔。
// 每筆先核對：課、字序、字、詞序、舊詞；對不上就整批停下、不寫任何檔。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIST = path.join(ROOT, 'docs/words/board837-replacements.csv');
const checkOnly = process.argv.includes('--check');

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c !== ''));
}

const [header, ...lines] = parseCsv(fs.readFileSync(LIST, 'utf8').replace(/^\uFEFF/, ''));
const col = Object.fromEntries(header.map((h, i) => [h, i]));
const items = lines.map(r => ({
  lesson: r[col['課']], charIdx: Number(r[col['第幾個字(0起)']]), char: r[col['字']],
  wordIdx: Number(r[col['第幾個詞']]) - 1, oldWord: r[col['舊詞']], newWord: r[col['新詞']],
  zhuyin: r[col['逐字注音']].split('.'),
}));

const lessons = new Map();
const errors = [];
for (const it of items) {
  if (!lessons.has(it.lesson)) {
    const file = path.join(ROOT, 'public/content', `${it.lesson}.json`);
    lessons.set(it.lesson, { file, data: JSON.parse(fs.readFileSync(file, 'utf8')), dirty: false });
  }
  const { data } = lessons.get(it.lesson);
  const c = data.chars[it.charIdx];
  const at = `${it.lesson} 第 ${it.charIdx + 1} 字「${it.char}」第 ${it.wordIdx + 1} 個詞`;
  if (!c || c.char !== it.char) { errors.push(`${at}：字對不上（現況 ${c?.char}）`); continue; }
  const cur = c.words[it.wordIdx]?.w;
  if (cur !== it.oldWord && cur !== it.newWord) { errors.push(`${at}：現況「${cur}」不是舊詞「${it.oldWord}」也不是新詞「${it.newWord}」`); continue; }
  if (!it.newWord.includes(it.char)) errors.push(`${at}：新詞「${it.newWord}」沒有「${it.char}」`);
  if (it.zhuyin.length !== [...it.newWord].length) errors.push(`${at}：新詞「${it.newWord}」注音 ${it.zhuyin.length} 個、字 ${[...it.newWord].length} 個`);
  const other = c.words[1 - it.wordIdx]?.w;
  if (other === it.newWord && it.wordIdx === 1) {
    // 兩詞一樣那類：第 1 詞可能也正在被換，套用後再由 check-word-cards 驗
  }
}
if (errors.length) {
  for (const e of errors) console.log(e);
  console.log(`FAIL apply-word-cards：${errors.length} 筆對不上，未寫任何檔`);
  process.exit(1);
}
if (checkOnly) {
  console.log(`PASS apply-word-cards --check：${items.length} 筆清單與現況對得上`);
  process.exit(0);
}

let changed = 0;
for (const it of items) {
  const entry = lessons.get(it.lesson);
  const c = entry.data.chars[it.charIdx];
  const curRuby = (c.words[it.wordIdx].ruby || []).map(r => r.z).join('.');
  if (c.words[it.wordIdx].w === it.newWord && curRuby === it.zhuyin.join('.')) continue;
  c.words[it.wordIdx] = {
    w: it.newWord,
    ruby: [...it.newWord].map((ch, i) => ({ c: ch, z: it.zhuyin[i] })),
  };
  const syncPair = (pair) => (pair && pair[0] === it.oldWord ? [it.newWord, it.zhuyin.join('.')] : pair);
  c.mainWord = syncPair(c.mainWord);
  c.moreWords = (c.moreWords || []).map(syncPair);
  c.textbookWords = (c.textbookWords || []).map(w => (w === it.oldWord ? it.newWord : w));
  entry.dirty = true;
  changed++;
}
let files = 0;
for (const { file, data, dirty } of lessons.values()) {
  if (!dirty) continue;
  fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
  files++;
}
if (files) execFileSync(process.execPath, [path.join(ROOT, 'scripts/gen-search-words.mjs')], { stdio: 'inherit' });
console.log(`apply-word-cards：換 ${changed} 個詞、改 ${files} 個課檔${files ? '＋search-words 索引' : ''}`);

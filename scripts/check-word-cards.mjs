// 拼詞的詞要是真的詞（看板 #837）：南一三年級有兩百多個詞是從句子中間切下來的（的尖、央有、們訂），翰林六下第 7～9 課配到前一個字的詞。
// 每個字的詞都要：含有這個字、兩個詞不一樣、在 data/word-known.json 裡（辭典有收，或逐個讀過）。
//   node scripts/check-word-cards.mjs [課文資料夾]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSharedJson } from './shared-data.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export function checkLesson(id, lesson, known) {
  const out = [];
  for (const [i, c] of (lesson.chars || []).entries()) {
    const words = (c.words || []).map(w => w.w);
    words.forEach((w, j) => {
      const at = `${id} 第 ${i + 1} 字「${c.char}」第 ${j + 1} 個詞「${w}」`;
      if (!w.includes(c.char)) out.push(`${at}：詞裡沒有「${c.char}」`);
      else if (words.indexOf(w) !== j) out.push(`${at}：跟前一個詞一樣`);
      else if (!known.has(w)) out.push(`${at}：不在 data/word-known.json（先查辭典；沒收就讀過再加進 read）`);
    });
  }
  return out;
}
export function loadKnown(file = path.join(ROOT, 'data/word-known.json')) {
  const k = file === path.join(ROOT, 'data/word-known.json') ? loadSharedJson('data/word-known.json', ROOT) : JSON.parse(fs.readFileSync(file, 'utf8'));
  return new Set([...k.dictionary, ...k.read]);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] || path.join(ROOT, 'public/content'), known = loadKnown();
  let lessons = 0, words = 0; const bad = [];
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
    const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (!Array.isArray(o.chars)) continue;
    lessons++; words += o.chars.reduce((n, c) => n + (c.words || []).length, 0); bad.push(...checkLesson(f.slice(0, -5), o, known));
  }
  for (const b of bad) console.log(b);
  console.log(`${bad.length ? 'FAIL' : 'PASS'} 拼詞：${lessons} 課、${words} 個詞，要改 ${bad.length} 個`);
  process.exit(bad.length ? 1 : 0);
}

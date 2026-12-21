// 看板 #222：產生首頁搜尋用語詞索引 public/content/search-words.json
// { lessonId: "詞1 詞2 …" }，來源為各課 JSON 的 words/textbookWords。
// 首頁第一次搜尋時才懶載入，不進首屏。課內容更新後重跑：node scripts/gen-search-words.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../public/content/', import.meta.url).pathname;
const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
const known = new Set();
for (const g of index.grades) for (const t of g.terms) for (const l of t.lessons) known.add(l.id);

const out = {};
for (const file of readdirSync(dir).sort()) {
  if (!file.endsWith('.json') || file === 'index.json' || file === 'search-words.json') continue;
  const lesson = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  if (!lesson.id || !known.has(lesson.id)) continue;
  const words = new Set();
  for (const w of lesson.textbookWords ?? []) if (typeof w === 'string' && w) words.add(w);
  for (const w of lesson.words ?? []) if (typeof w === 'string' && w) words.add(w);
  for (const e of [...(lesson.wordSentences ?? []), ...(lesson.wordExamples ?? [])]) if (e?.word) words.add(e.word);
  for (const c of lesson.chars ?? []) {
    for (const w of c.words ?? []) if (w?.w) words.add(w.w);
    for (const w of c.textbookWords ?? []) if (typeof w === 'string' && w) words.add(w);
  }
  if (words.size) out[lesson.id] = [...words].join(' ');
}
writeFileSync(join(dir, 'search-words.json'), JSON.stringify(out));
console.log(`search-words: ${Object.keys(out).length} lessons`);

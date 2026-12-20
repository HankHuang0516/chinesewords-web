// 來源登錄逐筆對帳（看板 #638，#222 缺口5）。
// 口徑：art manifest（docs/art/manifest.json）與 voice manifest 分片
// （docs/voice/manifest{,-2,-3,-4}.json）每一條目，依 lesson 前綴分冊
// （nani-gN / hanlin-gN / k1 / k1b；無 lesson 為 site，voice common 為 common）。
// 每冊必須在 docs/source-registry.json 有一筆宣告：sourceDoc 存在、
// manifestCount 與實際條目數吻合（新增條目未登錄即失敗）；
// 來源未查到或檔案待生成的條目逐筆列在 unknownIds / pendingIds，
// 且必須是該冊真實存在的 id、不重複。未解釋 = 無宣告冊的條目數
// + 筆數不吻合差額 + 無效 unknown/pending id 數，須為 0。
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

function bookOf(lesson, fallback) {
  const m = /^(nani-g\d|hanlin-g\d|k1b?)-/.exec(lesson || '');
  return m ? m[1] : fallback;
}

const groups = new Map(); // `${kind}/${book}` -> Set<id>
function add(kind, book, id) {
  const key = `${kind}/${book}`;
  if (!groups.has(key)) groups.set(key, new Set());
  groups.get(key).add(id);
}
for (const e of readJson('docs/art/manifest.json').entries) add('art', bookOf(e.lesson, 'site'), e.id);
for (const f of ['manifest.json', 'manifest-2.json', 'manifest-3.json', 'manifest-4.json']) {
  for (const e of readJson(`docs/voice/${f}`).entries) add('voice', bookOf(e.lesson, e.lesson || 'site'), e.id);
}

const registryPath = 'docs/source-registry.json';
const declarations = existsSync(join(root, registryPath)) ? readJson(registryPath).declarations : [];
const byKey = new Map(declarations.map((d) => [`${d.kind}/${d.book}`, d]));

let unexplained = 0;
let unknown = 0;
let pending = 0;
const lines = [];
for (const key of [...new Set([...groups.keys(), ...byKey.keys()])].sort()) {
  const ids = groups.get(key) || new Set();
  const d = byKey.get(key);
  if (!d) {
    unexplained += ids.size;
    lines.push(`${key} manifest=${ids.size} 無登錄宣告 未解釋=${ids.size}`);
    continue;
  }
  let bad = 0;
  if (d.manifestCount !== ids.size) bad += Math.abs(d.manifestCount - ids.size);
  if (!d.sourceDoc || !existsSync(join(root, d.sourceDoc))) bad += 1;
  const named = [...(d.unknownIds || []), ...(d.pendingIds || [])];
  if (new Set(named).size !== named.length) bad += named.length - new Set(named).size;
  for (const id of named) if (!ids.has(id)) bad += 1;
  unknown += (d.unknownIds || []).length;
  pending += (d.pendingIds || []).length;
  unexplained += bad;
  lines.push(`${key} manifest=${ids.size} 宣告=${d.manifestCount} status=${d.status} unknown=${(d.unknownIds || []).length} pending=${(d.pendingIds || []).length} 未解釋=${bad}`);
}
const total = [...groups.values()].reduce((s, v) => s + v.size, 0);
console.log(lines.join('\n'));
console.log(`TOTAL manifest=${total} unknownNamed=${unknown} pendingNamed=${pending} unexplained=${unexplained}`);
if (unexplained > 0) {
  console.error(`FAIL source-registry unexplained=${unexplained}`);
  process.exit(1);
}
console.log('PASS source-registry unexplained=0');

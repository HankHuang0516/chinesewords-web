// 來源登錄逐筆對帳（看板 #638，#222 缺口5）。
// 口徑：art manifest（docs/art/manifest.json）與 voice manifest 全量
// （docs/voice/manifest{,-2,-3,-4}.json 四分片 + manifest-additions*.json
// 增補，合併語意同 scripts/voice-manifest.mjs：alias 條目只併 uses、
// 同 id 但 text/file 不同即衝突失敗）每一條目，依 lesson 前綴分冊
// （nani-gN / hanlin-gN / k1 / k1b；無 lesson 為 site，voice common 為 common）。
// 每冊必須在 docs/source-registry.json 有一筆宣告：sourceDoc 存在、
// manifestCount 與實際條目數吻合（新增條目未登錄即失敗）；
// 來源未查到或檔案待生成的條目逐筆列在 unknownIds / pendingIds，
// 且必須是該冊真實存在的 id、不重複。未解釋 = 無宣告冊的條目數
// + 筆數不吻合差額 + 無效 unknown/pending id 數，須為 0。
// manifest-provenance.json 是 screen/source 出處表（id -> 畫面與教材出處，
// 非條目宇宙、不要求全量涵蓋）；其 key 必須存在於 voice 合併宇宙，
// 不存在的孤兒 key 逐筆列在 registry provenance.orphanIds，
// 且 orphanIds 必須與實際孤兒集合完全一致（多列/少列皆未解釋）。
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadVoiceManifest, voiceManifestAdditions } from './voice-manifest.mjs';
import { readJsonShared } from './shared-data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => readJsonShared(p, root);

function bookOf(lesson, fallback) {
  const m = /^(nani-g\d|hanlin-g\d|kangxuan-g\d|k1b?)-/.exec(lesson || '');
  return m ? m[1] : fallback;
}

const groups = new Map(); // `${kind}/${book}` -> Set<id>
function add(kind, book, id) {
  const key = `${kind}/${book}`;
  if (!groups.has(key)) groups.set(key, new Set());
  groups.get(key).add(id);
}
for (const e of readJson('docs/art/manifest.json').entries) add('art', bookOf(e.lesson, 'site'), e.id);
// 看板 #222：實檔補登錄 790 張存 additions 分片，計入 manifest 宇宙。
for (const f of ['manifest-additions-222-a.json', 'manifest-additions-222-b.json'])
  if (existsSync(join(root, 'docs/art', f)))
    for (const e of readJson(`docs/art/${f}`)) add('art', bookOf(e.lesson, 'site'), e.id);

let voiceEntries;
try {
  voiceEntries = loadVoiceManifest(root).entries;
} catch (err) {
  console.error(`FAIL source-registry voice manifest 合併失敗：${err.message}`);
  process.exit(1);
}
const voiceIds = new Set();
for (const e of voiceEntries) {
  add('voice', bookOf(e.lesson, e.lesson || 'site'), e.id);
  voiceIds.add(e.id);
}
const additionsFiles = voiceManifestAdditions(root);
const additionsEntries = additionsFiles.reduce(
  (n, rel) => n + JSON.parse(readFileSync(join(root, rel), 'utf8')).length, 0);

const registryPath = 'docs/source-registry.json';
const registry = existsSync(join(root, registryPath)) ? readJson(registryPath) : {};
const declarations = registry.declarations || [];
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

// manifest-provenance.json 出處表對帳：key 須在 voice 合併宇宙內，
// 孤兒 key 須與 registry provenance.orphanIds 逐筆完全一致。
const provenance = readJson('docs/voice/manifest-provenance.json');
const provKeys = new Set(Object.keys(provenance));
const orphans = [...provKeys].filter((id) => !voiceIds.has(id)).sort();
const declaredOrphans = [...((registry.provenance || {}).orphanIds || [])].sort();
let provBad = 0;
if (new Set(declaredOrphans).size !== declaredOrphans.length) provBad += declaredOrphans.length - new Set(declaredOrphans).size;
provBad += orphans.filter((id) => !declaredOrphans.includes(id)).length;
provBad += declaredOrphans.filter((id) => !orphans.includes(id)).length;
unexplained += provBad;
lines.push(`voice/provenance keys=${provKeys.size} 在宇宙內=${provKeys.size - orphans.length} 孤兒=${orphans.length} 宣告孤兒=${declaredOrphans.length} 未解釋=${provBad}`);

const total = [...groups.values()].reduce((s, v) => s + v.size, 0);
console.log(lines.join('\n'));
console.log(`voice additions files=${additionsFiles.length} entries=${additionsEntries} 合併後 voice=${voiceIds.size}`);
console.log(`TOTAL manifest=${total} unknownNamed=${unknown} pendingNamed=${pending} unexplained=${unexplained}`);
if (unexplained > 0) {
  console.error(`FAIL source-registry unexplained=${unexplained}`);
  process.exit(1);
}
console.log('PASS source-registry unexplained=0');

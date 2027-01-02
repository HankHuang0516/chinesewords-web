// 看板卡 1571：共用定稿資料「原檔＋每冊一檔」讀時合併。
// 新冊資料放 <原檔名去 .json>.d/<冊名>.json，例 data/stroke-fixes.d/kangxuan-g6-b.json；
// 原檔保留舊內容、以後不再加東西，各冊 PR 只寫自己的檔，合併不碰在一起。
// 合併規則：物件逐鍵合併；陣列照 id/bookId/kind+book/ref 對齊合併、其餘聯集；
// checked/copy_same_count/written_one_less 字串聯集；counts 同字不同畫數報錯。
// 同一個字/詞在兩冊 .d 檔寫不同的值就報錯，列出是哪兩檔；
// .d patch 蓋原檔既有值（覆寫語意），跨冊仍衝突。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

export const SHARED_DATA_FILES = [
  'data/stroke-fixes.json', 'data/stroke-order.json', 'data/word-known.json',
  'data/zhuyin-dict.json', 'data/ruby-word-overrides.json', 'data/ruby-dict-allow.json',
  'data/expansion/books.json', 'docs/source-registry.json', 'docs/art/manifest.json',
];
const CHAR_SET_KEYS = new Set(['checked', 'copy_same_count', 'written_one_less']);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function keyOf(item) {
  if (!isObj(item)) return null;
  if (item.id !== undefined) return `id:${item.id}`;
  if (item.bookId !== undefined) return `bookId:${item.bookId}`;
  if (item.kind !== undefined && item.book !== undefined) return `kind+book:${item.kind}/${item.book}`;
  if (item.ref !== undefined) return `ref:${item.ref}`;
  return null;
}

function merge(a, b, path, fileA, fileB, override = false) {
  if (eq(a, b)) return a;
  const key = path.split('.').at(-1);
  if (typeof a === 'string' && typeof b === 'string' && CHAR_SET_KEYS.has(key)) {
    return [...new Set([...a, ...b])].join('');
  }
  if (path === 'counts' && isObj(a) && isObj(b) && [...Object.values(a), ...Object.values(b)].every((v) => typeof v === 'string')) {
    const seen = new Map();
    for (const [file, counts] of [[fileA, a], [fileB, b]]) {
      for (const [n, chars] of Object.entries(counts)) {
        for (const ch of chars) {
          if (seen.has(ch) && seen.get(ch).n !== n && !override) {
            throw new Error(`共用資料衝突：字「${ch}」筆畫數 ${seen.get(ch).n}（${seen.get(ch).file}）vs ${n}（${file}）`);
          }
          seen.set(ch, { n, file });
        }
      }
    }
    const out = {};
    for (const [ch, { n }] of seen) out[n] = (out[n] ?? '') + ch;
    // 保持原檔順序：先原檔各畫數原字串，再補新字
    const ordered = {};
    const moved = override ? Object.values(b).join('') : '';
    for (const [n, chars] of Object.entries(a)) ordered[n] = [...chars].filter((ch) => !moved.includes(ch)).join('');
    for (const [n, chars] of Object.entries(b)) {
      ordered[n] = (ordered[n] ?? '') + [...chars].filter((ch) => !(ordered[n] ?? '').includes(ch)).join('');
    }
    return Object.fromEntries(Object.entries(ordered).filter(([, chars]) => chars));
  }
  if (isObj(a) && isObj(b)) {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) {
      out[k] = k in out ? merge(out[k], v, path ? `${path}.${k}` : k, fileA, fileB, override) : v;
    }
    return out;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const out = [...a];
    const index = new Map(out.map((item, i) => [keyOf(item), i]).filter(([k]) => k));
    for (const item of b) {
      const k = keyOf(item);
      if (k && index.has(k)) out[index.get(k)] = merge(out[index.get(k)], item, path, fileA, fileB, override);
      else if (!out.some((x) => eq(x, item))) out.push(item);
    }
    return out;
  }
  if (override) return b;
  throw new Error(`共用資料衝突：${path || '(root)'} 在 ${fileA} 與 ${fileB} 寫了不同的值（${JSON.stringify(a)} vs ${JSON.stringify(b)}）`);
}

export function mergeSharedData(base, extra, fileA, fileB, override = false) {
  const merged = merge(base, extra, '', fileA, fileB, override);
  if (isObj(merged) && Array.isArray(merged.entries) && 'total' in merged) {
    merged.total = merged.entries.length;
    if (isObj(merged.counts)) {
      const counts = {};
      for (const e of merged.entries) if (e.kind) counts[e.kind] = (counts[e.kind] ?? 0) + 1;
      merged.counts = counts;
    }
  }
  return merged;
}

// 逐檔記錄每個葉子值的來源，衝突時列得出是哪兩檔（逐檔合併會遺失來源）。
function checkConflicts(files) {
  const seen = new Map();
  const walk = (value, path, file, isPatch) => {
    const key = path.split('.').at(-1);
    if (path === 'counts' && isObj(value) && Object.values(value).every((v) => typeof v === 'string')) {
      for (const [n, chars] of Object.entries(value)) for (const ch of chars) {
        const at = `counts.${ch}`;
        if (seen.has(at) && seen.get(at).value !== n && seen.get(at).isPatch) {
          throw new Error(`共用資料衝突：字「${ch}」筆畫數 ${seen.get(at).value}（${seen.get(at).file}）vs ${n}（${file}）`);
        }
        seen.set(at, { value: n, file, isPatch });
      }
      return;
    }
    if (isObj(value)) { for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k, file, isPatch); return; }
    if (Array.isArray(value)) {
      for (const item of value) { const k = keyOf(item); if (k) walk(item, `${path}[${k}]`, file, isPatch); }
      return;
    }
    if (typeof value === 'string' && CHAR_SET_KEYS.has(key)) return; // 字串聯集不衝突
    if (path === 'total' || path.startsWith('counts.')) return; // manifest 總數照 entries 重算
    if (seen.has(path) && !eq(seen.get(path).value, value) && seen.get(path).isPatch) {
      throw new Error(`共用資料衝突：${path} 在 ${seen.get(path).file} 與 ${file} 寫了不同的值（${JSON.stringify(seen.get(path).value)} vs ${JSON.stringify(value)}）`);
    }
    seen.set(path, { value, file, isPatch });
  };
  files.forEach(([file, data], i) => walk(data, '', file, i > 0)); // 第一個原檔，patch 可蓋原檔、patch 互衝才報錯
}

// rel 例 'data/stroke-fixes.json'；root 預設目前目錄。讀原檔＋ .d/ 下每冊檔合併。
export function loadSharedJson(rel, root = '.') {
  const files = [[rel, JSON.parse(readFileSync(join(root, rel), 'utf8'))]];
  const dir = join(root, dirname(rel), `${basename(rel, '.json')}.d`);
  if (existsSync(dir)) {
    for (const name of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
      files.push([`${dirname(rel)}/${basename(rel, '.json')}.d/${name}`,
        JSON.parse(readFileSync(join(dir, name), 'utf8'))]);
    }
  }
  checkConflicts(files);
  return files.slice(1).reduce((merged, [file, extra]) => mergeSharedData(merged, extra, rel, file, true), files[0][1]);
}

// 給既有 readJson(rel) 幫手用：共用檔走合併讀取，其餘照舊。
export function readJsonShared(rel, root = '.') {
  if (SHARED_DATA_FILES.includes(rel)) return loadSharedJson(rel, root);
  return JSON.parse(readFileSync(join(root, rel), 'utf8'));
}

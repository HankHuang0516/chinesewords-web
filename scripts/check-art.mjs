// 美術守門：src 出現任何 emoji 就失敗；manifest 路徑缺檔也失敗。
// 開發期 --allow-missing 只檢查 emoji；正式發版不加旗標，全檔齊全才通過。
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const allowMissing = process.argv.includes('--allow-missing');

// emoji 與圖示字元（不含注音、標點、全形符號）
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/u;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

let failed = false;
for (const file of walk(join(root, 'src'))) {
  const text = readFileSync(file, 'utf8');
  text.split('\n').forEach((line, i) => {
    if (EMOJI.test(line)) {
      console.error(`emoji 殘留 ${file.slice(root.length + 1)}:${i + 1}: ${line.trim()}`);
      failed = true;
    }
  });
}

if (!allowMissing) {
  const manifest = JSON.parse(readFileSync(join(root, 'docs/art/manifest.json'), 'utf8'));
  // 看板 #222 additions 分片併入檢查。
  try {
    const extra = ['a', 'b'].flatMap((x) => JSON.parse(readFileSync(join(root, `docs/art/manifest-additions-222-${x}.json`), 'utf8')));
    manifest.entries.push(...extra); manifest.total = manifest.entries.length;
  } catch { /* 無分片 */ }
  // Keep malformed records visible without aborting checks on all other assets.
  const invalidPaths = manifest.entries.filter((e) => typeof e.path !== 'string' || !e.path.trim());
  const checkableEntries = manifest.entries.filter((e) => typeof e.path === 'string' && e.path.trim());
  if (invalidPaths.length) {
    console.error(`美術路徑無效 ${invalidPaths.length}/${manifest.total} 筆（前 10 筆）：`);
    for (const e of invalidPaths.slice(0, 10)) console.error(`  ${e.id}（${e.art}）`);
    failed = true;
  }
  const missing = checkableEntries.filter((e) => !existsSync(join(root, e.path)));
  if (missing.length) {
    console.error(`美術缺檔 ${missing.length}/${manifest.total} 張（前 10 張）：`);
    for (const e of missing.slice(0, 10)) console.error(`  ${e.path}（${e.art}）`);
    failed = true;
  }
  const oversize = checkableEntries.filter(
    (e) => existsSync(join(root, e.path)) && statSync(join(root, e.path)).size > e.maxBytes,
  );
  for (const e of oversize) {
    console.error(`美術超容量 ${e.path} > ${e.maxBytes} bytes`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(allowMissing ? 'check:art 通過（--allow-missing：只檢查 emoji）' : 'check:art 通過（emoji 無殘留、美術全檔齊全）');

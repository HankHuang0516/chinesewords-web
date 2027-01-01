// 美術守門：src 出現任何 emoji 就失敗；manifest 路徑缺檔也失敗。
// 開發期 --allow-missing 只檢查 emoji 和檔案打不打得開；正式發版不加旗標，全檔齊全才通過。
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSharedJson } from './shared-data.mjs';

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

// 圖和聲音的檔名對、內容卻是 base64 文字時，瀏覽器解不開（cw#652、#653 合併後 28 張故事圖顯示「插圖準備中」）。
const BASE64_TEXT = /^(?:data:[\w/+.-]+;base64,)?[A-Za-z0-9+/\r\n]{24,}={0,2}\s*$/;
for (const file of walk(join(root, 'public'))) {
  if (!/\.(?:webp|png|jpe?g|gif|mp3|wav|ogg|m4a|woff2?)$/i.test(file)) continue;
  const fd = openSync(file, 'r'), head = Buffer.alloc(64), n = readSync(fd, head, 0, 64, 0);
  closeSync(fd);
  if (n < 12 || BASE64_TEXT.test(head.toString('latin1', 0, n))) {
    console.error(`檔案打不開（內容是文字或空的，不是圖或聲音）${file.slice(root.length + 1)}`);
    failed = true;
  }
}

if (!allowMissing) {
  const manifest = loadSharedJson('docs/art/manifest.json', root);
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
console.log(allowMissing ? 'check:art 通過（--allow-missing：emoji 無殘留、圖和聲音都打得開）' : 'check:art 通過（emoji 無殘留、美術全檔齊全）');

// 看板 #735：圖像記憶卡資料檢查。37 符號逐筆齊、圖檔存在，缺一筆即 FAIL。
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rows = JSON.parse(readFileSync(join(root, 'src/data/bpmf-image-memory.json'), 'utf8'));
const symbols = new Set(rows.map((r) => r.symbol));
const arts = new Set(rows.map((r) => r.art));
const missing = rows.filter((r) => !existsSync(join(root, 'public/art', `${r.art}.webp`)));
const incomplete = rows.filter((r) => !r.level || !r.symbol || !r.word || !r.slogan || !r.shape || !r.art || !Array.isArray(r.wordZhuyin) || r.wordZhuyin.length !== [...r.word].length);
// #770：例詞完整注音須含目標符號；鴨子是ㄧㄚ不是只標ㄚ，口訣須明示ㄧㄚ。
const zhuyinBad = rows.filter((r) => !r.wordZhuyin?.some((z) => z.includes(r.symbol)));
const duck = rows.find((r) => r.symbol === 'ㄚ');
const duckBad = !duck || duck.wordZhuyin?.[0] !== 'ㄧㄚ' || !duck.slogan.includes('ㄧㄚ');
// 2026-12-22：記憶圖重做 30 張，圖上的東西跟例字不同 → pic 逐字有注音、含目標符號、口訣結尾是三次目標符號
const picBad = rows.filter((r) => (r.pic !== undefined || r.picZhuyin !== undefined)
  && (!r.pic || !Array.isArray(r.picZhuyin) || r.picZhuyin.length !== [...r.pic].length || !r.picZhuyin.some((z) => z.includes(r.symbol)) || !r.slogan.endsWith(`，${r.symbol.repeat(3)}`)));
const levels = new Set(rows.map((r) => r.level));

console.log(`rows=${rows.length} unique符號=${symbols.size} unique圖=${arts.size} 關卡=${levels.size} 缺圖=${missing.length} 欄位不全=${incomplete.length}`);
if (rows.length !== 37 || symbols.size !== 37 || arts.size !== 37 || levels.size !== 10 || missing.length || incomplete.length || zhuyinBad.length || duckBad || picBad.length) {
  console.error('FAIL 圖像記憶卡資料不齊', picBad.map((r) => r.symbol).join(''));
  process.exit(1);
}
console.log('PASS 圖像記憶卡 37/37');

// 看板 #735：圖像記憶卡資料檢查。37 符號逐筆齊、圖檔存在，缺一筆即 FAIL。
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rows = JSON.parse(readFileSync(join(root, 'src/data/bpmf-image-memory.json'), 'utf8'));
const symbols = new Set(rows.map((r) => r.symbol));
const arts = new Set(rows.map((r) => r.art));
const missing = rows.filter((r) => !existsSync(join(root, 'public/art', `${r.art}.webp.b64`)));
const incomplete = rows.filter((r) => !r.level || !r.symbol || !r.word || !r.slogan || !r.shape || !r.art);
const levels = new Set(rows.map((r) => r.level));

console.log(`rows=${rows.length} unique符號=${symbols.size} unique圖=${arts.size} 關卡=${levels.size} 缺圖=${missing.length} 欄位不全=${incomplete.length}`);
if (rows.length !== 37 || symbols.size !== 37 || arts.size !== 37 || levels.size !== 10 || missing.length || incomplete.length) {
  console.error('FAIL 圖像記憶卡資料不齊');
  process.exit(1);
}
console.log('PASS 圖像記憶卡 37/37');

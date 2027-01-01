// 用「正式版打包」跑部署快檢（2026-12-23，看板 #862）。
// PR 上的其他檢查都用一般打包；正式版（共用圖音）每一課只載入自己那課的清單，行為不一樣：
// cw#470 的拼詞圖借用別課的圖，PR 十三個檢查全綠，合併後部署才發現一進拼詞頁整頁當掉，主線卡住不能上線。
// 這支照部署的做法打包（VITE_CW_SHARED_MEDIA=production ＋ cw-shared-media-stage pack），擺成正式站的樣子（b/<版本>/）再跑
// audit-overflow --quick。跟一般快檢不同：畫面有任何 console／網路／頁面錯誤，或有圖沒載到，就算不過。
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';

const APP = '/AiHankApps/chinesewords/';
const BUILD = 'ci-shared-media';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const work = mkdtempSync(join(tmpdir(), 'cw-shared-media-'));
const dist = join(work, 'dist');
const root = join(work, 'site');
const output = process.env.AUDIT_OUTPUT || join(work, 'report');
// 一次打包兩份約 2 GB，跑完就刪（AUDIT_KEEP=1 留著查）
process.on('exit', () => { if (process.env.AUDIT_KEEP !== '1') rmSync(work, { recursive: true, force: true }); });

function run(command, args, env = {}) {
  const r = spawnSync(command, args, { stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) { console.error(`FAIL 正式版打包：${command} ${args.slice(0, 3).join(' ')} 結束碼 ${r.status}`); process.exit(r.status ?? 2); }
}
// 直接跑 vite build 不會觸發 npm prebuild，衍生檔（詞表/say例外表，不存git）要先產生，否則 import 解析失敗（看板卡1571 cw#965）
run(process.execPath, ['scripts/gen-derived.mjs']);
run('npx', ['vite', 'build', `--base=${APP}b/${BUILD}/`, '--outDir', dist, '--emptyOutDir', '--logLevel', 'warn'], { VITE_CW_SHARED_MEDIA: 'production' });
writeFileSync(join(dist, 'BUILD.txt'), `source: chinesewords-web ci ${BUILD}\n`);
mkdirSync(root);
mkdirSync(output, { recursive: true });
for (const args of [['init', '--root', root], ['pack', '--root', root, '--dist', dist, '--build', BUILD, '--shared-media', '--production'], ['activate', '--root', root, '--build', BUILD, '--production']]) {
  run(process.execPath, ['scripts/cw-shared-media-stage.mjs', ...args]);
}

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith(APP)) { res.writeHead(404).end(); return; }
  let file = normalize(join(root, path.slice(APP.length)));
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let code = 2;
try {
  const { spawn } = await import('node:child_process');
  code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/audit-overflow.cjs', `http://127.0.0.1:${server.address().port}${APP}b/${BUILD}/`, output, '--quick'], { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', c => resolve(c ?? 2));
  });
} finally { server.close(); }

if (!existsSync(join(output, 'findings.json'))) { console.error(`FAIL 正式版打包快檢：沒有跑出報告，結束碼 ${code}`); process.exit(code || 2); }
const report = JSON.parse(readFileSync(join(output, 'findings.json'), 'utf8'));
const missing = report.findings.filter(f => f.kind === '圖沒載到');
for (const e of report.consoleErrs.slice(0, 20)) console.error(`  錯誤 ${e}`);
for (const f of missing.slice(0, 20)) console.error(`  圖沒載到 ${JSON.stringify(f).slice(0, 200)}`);
const bad = report.consoleErrs.length + missing.length;
console.log(`${code === 0 && !bad && report.screens > 0 ? 'PASS' : 'FAIL'} 正式版打包快檢：看了 ${report.screens} 個畫面，錯誤 ${report.consoleErrs.length}、圖沒載到 ${missing.length}、版面擋點結束碼 ${code}`);
process.exit(code || (bad || !report.screens ? 1 : 0));

#!/usr/bin/env node
// Muse 的 GitHub 連線只能存文字，生好的 WebP 只能以 base64 文字推上來。
// 這支把 base64 文字解回真正的 WebP：
//   1. public/art/<課>/<id>.webp 內容是 base64 文字（開頭 UklGR）→ 原地解碼。
//   2. art-inbox/<課>/<id>.webp.b64 → 解碼寫到 manifest 的 path，刪掉 .b64。
// 每張都核對：manifest 有這個 id、解出來是 WebP（RIFF....WEBP）、不超過 maxBytes。
// 有任何一張不合格，結束碼 1；合格的照樣寫入。
import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/art/manifest.json'), 'utf8'));
const byId = new Map(manifest.entries.map((e) => [e.id, e]));

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

export function decodeBase64Text(text) {
  const body = text.trim().replace(/^data:image\/webp;base64,/, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(body)) return null;
  return Buffer.from(body, 'base64');
}

export function isWebp(buf) {
  return buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP';
}

const jobs = [];
for (const file of walk(path.join(root, 'public/art'))) {
  if (!file.endsWith('.webp')) continue;
  const head = fs.readFileSync(file).subarray(0, 8);
  if (head.toString('latin1', 0, 4) === 'RIFF') continue; // 已經是真的 WebP
  const id = path.relative(path.join(root, 'public/art'), file).replace(/\\/g, '/').replace(/\.webp$/, '');
  jobs.push({ source: file, id, remove: false });
}
for (const file of walk(path.join(root, 'art-inbox'))) {
  if (!file.endsWith('.webp.b64')) continue;
  const id = path.relative(path.join(root, 'art-inbox'), file).replace(/\\/g, '/').replace(/\.webp\.b64$/, '');
  jobs.push({ source: file, id, remove: true });
}

let failed = 0;
for (const job of jobs) {
  const rel = path.relative(root, job.source);
  const entry = byId.get(job.id);
  if (!entry) { console.log(`✗ ${rel}：manifest 沒有 ${job.id}`); failed++; continue; }
  const buf = decodeBase64Text(fs.readFileSync(job.source, 'utf8'));
  if (!buf) { console.log(`✗ ${rel}：不是 base64 文字`); failed++; continue; }
  if (!isWebp(buf)) { console.log(`✗ ${rel}：解出來不是 WebP`); failed++; continue; }
  if (buf.length > entry.maxBytes) { console.log(`✗ ${rel}：${buf.length} bytes，超過上限 ${entry.maxBytes}`); failed++; continue; }
  const dest = path.join(root, entry.path);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  if (job.remove) fs.unlinkSync(job.source);
  console.log(`✓ ${job.id}：${buf.length} bytes → ${entry.path}`);
}
console.log(`共 ${jobs.length} 張，合格 ${jobs.length - failed}，不合格 ${failed}`);
process.exit(failed ? 1 : 0);

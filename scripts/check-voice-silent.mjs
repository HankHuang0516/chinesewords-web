// 靜音音檔檢查：public/voice、public/audio 底下每個 mp3（含傳輸用 .mp3.b64）都要真的有聲音。
// 起因：2026-12-22 發現翰林二年級 24 課 2,192 個音檔從 2026-12-19 上線起全是靜音、南一五年級 313 個語詞只剩一聲雜音，
//   既有檢查只看檔案在不在、清單對不對，沒看有沒有聲音。
// 作法：不解碼，直接讀 MP3 每一幀的 part2_3_length（這一幀有幾個位元的聲音資料），取整個檔平均。
//   實測 25,680 個檔：有念字的最低 600 以上，靜音和只剩雜音的都在 200 以下，門檻取 300。
// 還沒補完的列在 docs/voice/silent-known.json：不在名單上的靜音檔一律擋；名單上的補好了沒拿掉也擋，所以名單只會變短。
// 用法：node scripts/check-voice-silent.mjs [根目錄，預設 public]；有靜音檔就列出來、結束碼 1。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RATE = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
const KBPS = { 3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const bits = (b, pos, n) => { let v = 0; for (let i = 0; i < n; i++, pos++) v = (v << 1) | ((b[pos >> 3] >> (7 - (pos & 7))) & 1); return v; };

export function mp3Frames(b) {
  let p = 0, frames = 0, total = 0;
  if (b.length > 10 && b.toString('latin1', 0, 3) === 'ID3') p = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127));
  while (p + 40 < b.length) {
    const ver = (b[p + 1] >> 3) & 3, layer = (b[p + 1] >> 1) & 3, br = b[p + 2] >> 4, sr = (b[p + 2] >> 2) & 3;
    if (b[p] !== 0xff || (b[p + 1] & 0xe0) !== 0xe0 || ver === 1 || layer !== 1 || br === 0 || br === 15 || sr === 3) { p++; continue; }
    const m1 = ver === 3, mono = b[p + 3] >> 6 === 3, kbps = KBPS[m1 ? 3 : 2][br], len = Math.floor((m1 ? 144000 : 72000) * kbps / RATE[ver][sr]) + ((b[p + 2] >> 1) & 1);
    const side = p + 4 + (b[p + 1] & 1 ? 0 : 2), size = m1 ? (mono ? 17 : 32) : (mono ? 9 : 17);
    // Xing／Info 標頭那一幀沒有聲音，不算
    const tag = b.toString('latin1', side + size, side + size + 4);
    if (tag !== 'Xing' && tag !== 'Info') {
      const ch = mono ? 1 : 2, head = m1 ? 9 + (mono ? 5 : 3) + 4 * ch : 8 + (mono ? 1 : 2);
      let any = 0; for (let c = 0; c < ch * (m1 ? 2 : 1); c++) any += bits(b, side * 8 + head + c * (m1 ? 59 : 63), 12);
      frames++; total += any;
    }
    p += Math.max(len, 24);
  }
  return { frames, avg: frames ? total / frames : 0 };
}
export const MIN_AVG_BITS = 300;
export const isSilent = b => { const { frames, avg } = mp3Frames(b); return frames === 0 || avg < MIN_AVG_BITS; };

export function findSilent(root) {
  const out = []; let n = 0;
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f);
    else if (/\.mp3(\.b64)?$/.test(e.name)) { n++; const raw = fs.readFileSync(f); if (isSilent(e.name.endsWith('.b64') ? Buffer.from(raw.toString('latin1').replace(/\s+/g, ''), 'base64') : raw)) out.push(path.relative(root, f)); }
  } };
  for (const d of ['voice', 'audio']) if (fs.existsSync(path.join(root, d))) walk(path.join(root, d));
  return { n, silent: out.sort() };
}

// 名單比對：fresh＝新冒出來的靜音檔；stale＝已經有聲音（或檔案不在了）卻還留在名單上
export function againstKnown(silent, known) {
  const s = new Set(silent), k = new Set(known);
  return { fresh: silent.filter(f => !k.has(f)), stale: known.filter(f => !s.has(f)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { n, silent } = findSilent(process.argv[2] || 'public');
  const KNOWN = 'docs/voice/silent-known.json', known = !process.argv[2] && fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')).files : [];
  const { fresh, stale } = againstKnown(silent, known);
  const list = (title, files) => {
    const by = new Map(); for (const f of files) { const d = path.dirname(f); by.set(d, [...(by.get(d) || []), f]); }
    console.error(`check:voice-silent 失敗 ${files.length} 項：${title}（共查 ${n} 個）`);
    for (const [d, fs2] of [...by].slice(0, 40)) console.error(`  ${d}：${fs2.length} 個，例 ${path.basename(fs2[0])}`);
  };
  if (fresh.length) list('這些音檔沒有聲音或只剩雜音', fresh);
  if (stale.length) list(`這些已經有聲音，請從 ${KNOWN} 拿掉`, stale);
  if (fresh.length || stale.length) process.exit(1);
  console.log(`check:voice-silent PASS：查 ${n} 個音檔，沒有新的靜音檔${known.length ? `；還有 ${known.length} 個已知靜音等重生` : ''}`);
}

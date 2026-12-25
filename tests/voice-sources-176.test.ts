import { describe, expect, it } from 'vitest';
import { createHash } from 'crypto';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';

// 看板 #176：索引外語音來源（companions / dictation）逐段完整性防呆。
// #139 只查 20 包 index.json language，漏掉索引外音檔本身粵語（aju/02）
// 與 dictation 提示怪異（22050Hz、發音含糊）。本測試在舊問題資料下會失敗：
// 舊 aju/02、prompt-01/02 的 sha256 在封鎖清單，且舊 prompt 取樣率非 24000。

const BANNED_SHA256 = new Set([
  // aju/02 舊版：粵語「換你試試看」（whisper small zh 0.814）
  'f4f84465992424ae297e4ff8856b3c18145af40dc76a2d02d29679f6831133fc',
  // dictation prompt-01/02 舊版：22050Hz、whisper 聽錯關鍵詞
  '2103201411317126a7ed1a395cfea7e5199c37f5ae44bbfdfd17a162930f4ff3',
  'f248a446c9a9e41060a6f2c7c28a58c1be210ff18919425696a24630bc0b9d73',
  // #1058 aju/02 舊版：「換你試試看！」是上場邀請句、分類放錯，寫完交卷後
  // 不該播。台詞與音檔已改「你寫得很認真！」（2026-12-25 Mac 以 aju 固定
  // 聲音重生）；舊 sha 留在封鎖清單，防舊句音檔回歸。
  '9a2979565c9b6f83ec4395d2a798898dae8fb2d0a862cd4a24b8d034fa65cd63',
]);

function decodeB64(path: string): Buffer {
  const text = readFileSync(path, 'utf8').trim();
  expect(text.startsWith('data:')).toBe(false);
  // 既有 companions 為換行包裝 base64，runtime atob 會忽略空白；解碼前先剝空白
  return Buffer.from(text.replace(/\s+/g, ''), 'base64');
}

// MP3 frame header 取樣率（跳過 ID3v2）
function mp3SampleRate(buf: Buffer): number {
  let off = 0;
  if (buf.subarray(0, 3).toString() === 'ID3') {
    off = 10 + ((buf[6] & 0x7f) << 21 | (buf[7] & 0x7f) << 14 | (buf[8] & 0x7f) << 7 | (buf[9] & 0x7f));
  }
  for (let i = off; i < buf.length - 4; i++) {
    if (buf[i] === 0xff && (buf[i + 1] & 0xe0) === 0xe0) {
      const version = (buf[i + 1] >> 3) & 0x3;
      const srIdx = (buf[i + 2] >> 2) & 0x3;
      const base = [44100, 48000, 32000][srIdx];
      if (!base) continue;
      return version === 3 ? base : version === 2 ? base / 2 : base / 4;
    }
  }
  return 0;
}

function checkClip(path: string) {
  expect(existsSync(path), path).toBe(true);
  const buf = decodeB64(path);
  expect(buf.length).toBeGreaterThan(1000);
  expect(mp3SampleRate(buf), path).toBe(24000);
  const sha = createHash('sha256').update(buf).digest('hex');
  expect(BANNED_SHA256.has(sha), `${path} 是 #176 已知問題舊檔`).toBe(false);
}

describe('索引外語音來源完整性（#176）', () => {
  it('companions 5 角色 x 6 句齊全且格式一致', () => {
    for (const role of ['xiaocheng', 'aju', 'xiaoya', 'teacher', 'yuanyuan']) {
      for (let n = 1; n <= 6; n++) {
        checkClip(join('public/voice/companions', role, `0${n}.mp3.b64`));
      }
    }
  });

  it('dictation 提示 2 版齊全（在白紙上寫寫看／想一想）', () => {
    checkClip('public/voice/dictation/prompt-01.mp3.b64');
    checkClip('public/voice/dictation/prompt-02.mp3.b64');
    const prompt = readFileSync('src/dictation/prompt.ts', 'utf8');
    expect(prompt).toContain('在白紙上寫寫看');
    expect(prompt).toContain('voice/dictation/prompt-01.mp3.b64');
  });

  it('Hank 兩句觸發路徑存在', () => {
    const companions = readFileSync('src/speech/companions.ts', 'utf8');
    // #1058：「換你試試看」分類錯誤已移除（時機檢查見 board1058 測試）
    expect(companions).not.toContain('換你試試看');
    const say = readFileSync('src/speech/say.ts', 'utf8');
    // clip 吃語速、dictation 有停頓與文字退回（#176 播放層修復）
    expect(say).toContain('fallbackText');
    expect(say).toContain('dictationPromptVariants');
  });

  it('src 內硬編碼 voice/*.mp3.b64 路徑都有實體檔', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap(e =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
    const refs = new Set<string>();
    for (const f of walk('src').filter(f => /\.tsx?$/.test(f))) {
      for (const m of readFileSync(f, 'utf8').matchAll(/voice\/[\w/-]+\.mp3\.b64/g)) refs.add(m[0]);
    }
    for (const ref of [...refs].filter(r => !r.includes('0N'))) { // 註解佔位 prompt-0N 非實體檔
      // companions 路徑由模板組出，字面量僅 dictation 等；逐一驗存在
      expect(existsSync(join('public', ref)), ref).toBe(true);
    }
  });
});

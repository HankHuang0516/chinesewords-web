import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { againstKnown, findSilent, isSilent, mp3Frames } from '../scripts/check-voice-silent.mjs';

// 2026-12-22：翰林二年級 2,192 個音檔上線兩天半全是靜音，檢查只看檔案在不在 → 每個音檔都要真的有聲音
const GOOD = 'public/voice/hanlin-g3-a-l01/hanlin-g3-a-l01-sent-01.mp3';
// MPEG-2 Layer III、64 kbps、24 kHz、單聲道，每幀 192 bytes，聲音資料長度欄位填 bits
const fake = (bits: number, n = 40) => Buffer.concat(Array.from({ length: n }, () => {
  const f = Buffer.alloc(192); f.set([0xff, 0xf3, 0x84, 0xc4]);
  const v = bits & 4095; f[5] = (v >> 5) & 127; f[6] = (v & 31) << 3; return f;
}));

describe('靜音音檔檢查', () => {
  it('讀得出每一幀的聲音資料量', () => {
    expect(mp3Frames(fake(0))).toEqual({ frames: 40, avg: 0 });
    expect(mp3Frames(fake(1000)).avg).toBe(1000);
  });
  it('靜音、極微弱底噪、讀不出聲音的檔都擋；正常念字的不擋', () => {
    expect(isSilent(fake(0))).toBe(true);
    expect(isSilent(fake(60))).toBe(true);
    expect(isSilent(Buffer.from('not audio'))).toBe(true);
    expect(isSilent(fake(700))).toBe(false);
    expect(isSilent(fs.readFileSync(GOOD))).toBe(false);
  });
  it('掃資料夾：放進一個靜音檔就抓到，拿掉就過（含 .mp3.b64）', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-silent-')); const d = path.join(root, 'voice', 'x'); fs.mkdirSync(d, { recursive: true });
    fs.copyFileSync(GOOD, path.join(d, 'ok.mp3')); expect(findSilent(root)).toEqual({ n: 1, silent: [] });
    fs.writeFileSync(path.join(d, 'bad.mp3'), fake(0)); fs.writeFileSync(path.join(d, 'bad.mp3.b64'), fake(0).toString('base64'));
    expect(findSilent(root)).toEqual({ n: 3, silent: ['voice/x/bad.mp3', 'voice/x/bad.mp3.b64'] });
    fs.rmSync(path.join(d, 'bad.mp3')); fs.rmSync(path.join(d, 'bad.mp3.b64')); expect(findSilent(root).silent).toEqual([]);
  });
  it('已知靜音名單只能變短：新的靜音檔擋、補好了沒拿掉也擋', () => {
    expect(againstKnown(['a', 'b'], ['a', 'b'])).toEqual({ fresh: [], stale: [] });
    expect(againstKnown(['a', 'b', 'c'], ['a', 'b']).fresh).toEqual(['c']);
    expect(againstKnown(['a'], ['a', 'b']).stale).toEqual(['b']);
  });
});

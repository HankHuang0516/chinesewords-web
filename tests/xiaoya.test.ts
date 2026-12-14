import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { XIAOYA_EXPRESSIONS } from '../src/components/Xiaoya';

describe('小芽靜態素材', () => {
  it.each(XIAOYA_EXPRESSIONS)('%s 比對透明 WebP、容量及 CapCut 首幀尺寸', (expression) => {
    const art = readFileSync(`public/art/common/xiaoya-${expression}.webp`);
    expect(art.subarray(0, 4).toString()).toBe('RIFF');
    expect(art.subarray(8, 16).toString()).toBe('WEBPVP8X');
    expect(art[20] & 0x10).toBe(0x10); // VP8X Alpha
    expect(art[20] & 0x02).toBe(0); // 不含動畫
    expect(art.byteLength).toBeLessThanOrEqual(30_000);

    const frame = readFileSync(`docs/art/capcut-first-frames/xiaoya-${expression}.png`);
    expect(frame.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(frame.readUInt32BE(16)).toBe(1024);
    expect(frame.readUInt32BE(20)).toBe(1024);
  });
});

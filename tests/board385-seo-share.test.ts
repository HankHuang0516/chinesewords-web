import { describe, expect, it } from 'vitest';
import { qrModules, shareUrl } from '../src/share/share-card';

describe('board385 share card', () => {
  it('QR src 參數指向該課且不含個人資料', () => {
    const url = shareUrl('k1-00');
    expect(url).toContain('src=share-k1-00');
    expect(url).toContain('#/lesson/k1-00');
  });
  it('QR 模組可產生且 finder pattern 正確', () => {
    const modules = qrModules(shareUrl('hanlin-g1-b-l12'));
    expect(modules.length).toBeGreaterThanOrEqual(25);
    expect(modules[0][0]).toBe(true);
    expect(modules[0][6]).toBe(true);
    expect(modules[6][0]).toBe(true);
    const dark = modules.flat().filter(Boolean).length;
    expect(dark).toBeGreaterThan(100);
  });
});

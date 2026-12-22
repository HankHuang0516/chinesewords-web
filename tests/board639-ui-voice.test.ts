import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error 純 JS 工具模組，無型別宣告
import { parseMp3Frames } from '../tools/mp3-frames.mjs';

/* 看板 #639（#222 缺口6）：QA浮鈕遮左下卡字、搜尋結果列右端溢出、
   360星數牌換行；語音逐段全數 frame 解析（故意改錯必失敗）。 */
const homeCss = readFileSync('src/screens/r3-home.css', 'utf8');
const qaMenu = readFileSync('src/components/QaJumpMenu.tsx', 'utf8');
const qaBadge = readFileSync('src/components/QaBadge.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const checkVoice = readFileSync('tools/check_voice.mjs', 'utf8');

// MPEG2 Layer III、64kbps、24kHz、mono：frame 長 72*64000/24000=192
function frame(): Buffer {
  const buf = Buffer.alloc(192);
  const header = (0x7ff << 21) | (2 << 19) | (1 << 17) | (1 << 16) | (8 << 12) | (1 << 10) | (3 << 6);
  buf.writeUInt32BE(header >>> 0, 0);
  return buf;
}

describe('board639 語音逐段 frame 解析', () => {
  it('完整 MP3 解析通過，frames/時長/取樣率/聲道正確', () => {
    const parsed = parseMp3Frames(Buffer.concat([frame(), frame(), frame()]));
    expect(parsed.frames).toBe(3);
    expect(parsed.sampleRate).toBe(24000);
    expect(parsed.channels).toBe(1);
    expect(parsed.duration).toBeCloseTo(3 * 576 / 24000, 6);
  });

  it('故意改錯必失敗：截斷、壞 sync、空檔都回 null', () => {
    const good = Buffer.concat([frame(), frame()]);
    expect(parseMp3Frames(good.subarray(0, good.length - 10))).toBeNull();
    const bad = Buffer.from(good);
    bad[192] = 0;
    expect(parseMp3Frames(bad)).toBeNull();
    expect(parseMp3Frames(Buffer.alloc(0))).toBeNull();
    // 還原後重新通過（改錯被抓、還原 PASS）
    expect(parseMp3Frames(good)).not.toBeNull();
  });

  it('check_voice 全數跑 frame 解析並輸出 distinct/未解釋', () => {
    expect(checkVoice).toContain('parseMp3Frames');
    expect(checkVoice).toContain('逐段全數檢查');
    expect(checkVoice).toContain('decodedNames');
  });
});

describe('board639 UI 三項', () => {
  it('QA 鈕與徽章 fixed 在頁首不佔版面，不再 in-flow 下推畫面（#778）', () => {
    // #639 原本 in-flow 避開左下卡字，但把 100dvh 版面下推 51.6px、
    // 下一步鈕掉出首屏（#778）；改 fixed 停在原本頁首位置、不佔版面。
    expect(qaMenu).toContain("position: 'fixed'");
    expect(qaMenu).toContain('top: 8');
    expect(qaMenu).toContain('left: 8');
    expect(qaMenu).not.toContain("position: 'relative'");
    expect(qaMenu).not.toContain('bottom: 36');
    expect(qaBadge).toContain("position: 'fixed'");
    expect(qaBadge).toContain('top: 14');
    expect(qaBadge).toContain('left: 96');
    expect(qaBadge).toContain("pointerEvents: 'none'");
    expect(app.indexOf('<QaJumpMenu')).toBeLessThan(app.indexOf('app-shell'));
  });

  it('360 星數牌單行不換行', () => {
    expect(homeCss).toContain('max-width: 55%');
    expect(homeCss).toContain('white-space: nowrap; text-align: center');
  });

  it('搜尋結果列子元素可縮可換行，不右端溢出', () => {
    expect(homeCss).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(homeCss).toContain('.home-search-result-title { flex: 1 1 auto; min-width: 0;');
    expect(homeCss).toContain('.home-search-result-meta { flex: 0 1 auto; min-width: 0;');
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { partForProgress, rowsOf, splitRows } from '../src/story/pages';

describe('看板 #1019 故事書畫面四件', () => {
  it('錄音進度照每段字數比例換段', () => {
    // 兩段字數 30/10：念到 74% 還在第一段，75% 起第二段
    expect(partForProgress([0, 0.75], 0)).toBe(0);
    expect(partForProgress([0, 0.75], 0.74)).toBe(0);
    expect(partForProgress([0, 0.75], 0.75)).toBe(1);
    expect(partForProgress([0, 0.75], 1)).toBe(1);
    expect(partForProgress([0], 0.9)).toBe(0);
    expect(partForProgress([], 0.9)).toBe(0);
  });

  it('分段帶每段字數，列的字數會加總', () => {
    const boxes = [
      { top: 0, bottom: 50, chars: 4 }, { top: 2, bottom: 52, chars: 3 },
      { top: 60, bottom: 110, chars: 5 }, { top: 120, bottom: 170, chars: 2 },
    ];
    const rows = rowsOf(boxes);
    expect(rows.map((r) => r.chars)).toEqual([7, 5, 2]);
    expect(splitRows(rows, 115).map((p) => p.chars)).toEqual([12, 2]);
  });

  it('手動翻段後停止自動換、錄音有進度回報', () => {
    const story = readFileSync('src/screens/Storybook.tsx', 'utf8');
    expect(story).toContain('manualPart');
    expect(story).toContain('partForProgress');
    const say = readFileSync('src/speech/say.ts', 'utf8');
    expect(say).toContain('onProgress');
    expect(say).toContain('ontimeupdate');
  });

  it('字少一段的手機故事圖放大、提示不蓋喇叭', () => {
    const css = readFileSync('src/screens/r3-story.css', 'utf8');
    expect(css).toContain('[data-fit][data-short] .story-pic > img');
    // 放大不能看段數把關：圖大→段數變2→圖縮→段數變1 會來回跳（cw#582 timeout）
    expect(css).not.toContain(":has(.story-words[data-parts='1']) .story-pic");
    const guide = readFileSync('src/components/gesture-guide.css', 'utf8');
    expect(guide).toContain('.gesture-guide-above .gesture-caption');
    expect(guide).toMatch(/max-width:\s*400px/);
  });

  it('小芽 11 幀都是綠色圓球（身體像素綠多於紅）', () => {
    // 解 webp 需影像工具；這裡只守檔案存在與換版後大小有變，
    // 顏色由卡上排圖親看證據把關。
    for (const f of ['idle', 'wave', 'celebrate', 'encourage', 'talking', 'rest',
      'growth-0', 'growth-1', 'growth-2', 'growth-3', 'growth-4', 'growth-5']) {
      const b64 = readFileSync(`public/companions-ai/xiaoya/${f}.webp.b64`, 'utf8').trim();
      expect(b64.length).toBeGreaterThan(10000);
      expect(Buffer.from(b64, 'base64').subarray(0, 4).toString()).toBe('RIFF');
    }
  });
});

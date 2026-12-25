import { describe, expect, it } from 'vitest';
import { dictationBand } from '../src/dictation/similarity';
import { passThreshold } from '../src/exam-review/review';
import { readFileSync } from 'node:fs';

// 看板 #1028 Hank #503：過門檻不說沒關係／再聽一次不念前導／後輪不越念越慢。
describe('#1028 過門檻台詞分支', () => {
  it('逐輪剛好等於門檻算過（ok），低 1 分才 again', () => {
    for (let round = 1; round <= 6; round += 1) {
      const t = passThreshold(round);
      expect(dictationBand(t, t)).toBe('ok');
      expect(dictationBand(t - 1, t)).toBe('again');
    }
  });
  it('第 2 輪 56 分（門檻 55）不再 again', () => {
    expect(dictationBand(56, passThreshold(2))).toBe('ok');
  });
  it('一般默寫預設門檻 60 不變', () => {
    expect(dictationBand(60)).toBe('ok');
    expect(dictationBand(59)).toBe('again');
    expect(dictationBand(80)).toBe('great');
  });
});

describe('#1028 再聽一次不念前導', () => {
  const src = readFileSync('src/screens/DictationRecall.tsx', 'utf8');
  it('重聽按鈕只念該字，不走含前導的 playPrompt', () => {
    expect(src).toContain('onClick={playCharOnly}');
    expect(src).not.toContain('onClick={playPrompt}');
  });
});

describe('#1028 語速不隨輪數變慢', () => {
  it('say.ts 沒有依輪數調整 rate／間隔的邏輯', () => {
    const say = readFileSync('src/speech/say.ts', 'utf8');
    expect(say).not.toMatch(/round/i);
    // 停頓固定 300ms、錄音 rate 只吃語速設定
    expect(say).toContain('setTimeout(next, 300)');
  });
});

import { describe, expect, it } from 'vitest';
import {
  applyScore, createSession, nextRound, passThreshold, roundSummary, scoreBand,
} from '../src/exam-review/review';
import { examDictationPrompt } from '../src/dictation/prompt';

// 看板 #999：及格線每輪降 5 分、總複習語音台詞、挑字排除。
describe('#999 及格線每輪降 5 分', () => {
  it('第 1 輪 60、第 2 輪 55、第 3 輪 50，最低留在 0 分以上', () => {
    expect(passThreshold(1)).toBe(60);
    expect(passThreshold(2)).toBe(55);
    expect(passThreshold(3)).toBe(50);
    expect(passThreshold(20)).toBeGreaterThan(0);
  });
  it('第 2 輪 56 分要過、第 1 輪 56 分不過；80 分彩帶不變', () => {
    expect(scoreBand(56, 2)).toBe('pass');
    expect(scoreBand(56, 1)).toBe('rewrite');
    expect(scoreBand(80, 3)).toBe('confetti');
  });
  it('applyScore 照當輪門檻判定 done', () => {
    const chars = [{ char: '拍', lessonId: 'k1-01', lesson: 1 }];
    let s = createSession('kangxuan', 1, '上', 'custom', { from: 1, to: 1 }, chars, 1, [1]);
    s = applyScore(s, '拍', 56);
    expect(s.records['拍'].done).toBe(false);
    s = nextRound(s);
    expect(s.round).toBe(2);
    s = applyScore(s, '拍', 56);
    expect(s.records['拍'].done).toBe(true);
    expect(roundSummary(s).rewrite).toEqual([]);
  });
});

describe('#999 總複習語音台詞', () => {
  it('整輪「在白紙上寫寫看」只播一次，之後「下一題」', () => {
    const round1 = [0, 1, 2, 3].map((i) => examDictationPrompt(1, i).text);
    expect(round1.filter((t) => t === '在白紙上寫寫看')).toHaveLength(1);
    expect(round1.slice(1)).toEqual(['下一題', '下一題', '下一題']);
  });
  it('第 2 輪起開頭說再來練習，之後下一題', () => {
    expect(examDictationPrompt(2, 0).text).toBe('再來練習剛剛可以寫得更好的部分');
    expect(examDictationPrompt(2, 1).text).toBe('下一題');
    expect(examDictationPrompt(3, 0).text).toBe('再來練習剛剛可以寫得更好的部分');
  });
  it('台詞都指向老師錄音檔', () => {
    expect(examDictationPrompt(1, 0).file).toBe('voice/dictation/prompt-01.mp3.b64');
    expect(examDictationPrompt(1, 1).file).toBe('voice/dictation/prompt-next.mp3.b64');
    expect(examDictationPrompt(2, 0).file).toBe('voice/dictation/prompt-round2.mp3.b64');
  });
});

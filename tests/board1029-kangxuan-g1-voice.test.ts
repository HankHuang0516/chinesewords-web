// 看板 #1029：康軒一年級非老師配音全面檢討。
// 逐處總數＝老師＋非老師＋裝置 TTS，未解釋 0；非老師與 TTS 處數只准變少
// （baseline 上限，補錄接線後只能下調）。已有老師錄音沒接上必須為 0。
// 負控：放進舊錯資料（老師錄音被改指非老師檔／索引拿掉）必須抓到，
// 處數變多會超過 baseline 而 FAIL；還原 PASS。
import { describe, expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { findWireable, judgeRow, kangxuanG1Audit } from '../scripts/kangxuan-g1-voice.mjs';

// 上限（補錄上線後調低）：老師 2085＋非老師 24＋TTS 0。
// #1066「早上好/晚上好」改「早安/晚安」新句待老師重錄，TTS 259→262，重錄後調低。
const NON_TEACHER_BASELINE = 24;
const TTS_BASELINE = 0;

describe('board1029 kangxuan g1 voice audit', () => {
  it('逐處對帳未解釋 0、非老師/TTS 不超過 baseline、可接線 0', () => {
    const { counts, total, wireable, missingList } = kangxuanG1Audit('.');
    expect(counts.teacher + counts['non-teacher'] + counts.tts).toBe(total);
    expect(counts['non-teacher']).toBeLessThanOrEqual(NON_TEACHER_BASELINE);
    expect(counts.tts).toBeLessThanOrEqual(TTS_BASELINE);
    expect(wireable).toEqual([]);
    expect(missingList).toEqual([]);      // 12/26 全部補齊，之後不准再出現缺老師錄音的台詞
  });

  it('負控：舊錯資料（改指非老師檔）會被抓到可接線、非老師數增加', () => {
    const teacherFiles = new Set(['k1-01/k1-l01-story-04.mp3']);
    const entries = [
      { text: '左手上，右手下。', file: 'public/voice/k1-01/k1-l01-story-04.mp3' },
      { text: '左手上，右手下', file: 'public/voice/k1-01/k1-l01-sent-09.mp3' },
    ];
    const wrong = [{ scope: 'k1-01', kind: 'sentence', text: '左手上，右手下', cls: 'A', file: 'k1-01/k1-l01-sent-09.mp3', judge: '' }];
    wrong[0].judge = judgeRow(wrong[0], teacherFiles);
    expect(wrong[0].judge).toBe('non-teacher');
    expect(findWireable(wrong, entries, teacherFiles)).toHaveLength(1);
    const fixed = [{ ...wrong[0], file: 'k1-01/k1-l01-story-04.mp3' }];
    fixed[0].judge = judgeRow(fixed[0], teacherFiles);
    expect(fixed[0].judge).toBe('teacher');
    expect(findWireable(fixed, entries, teacherFiles)).toEqual([]);
    // 索引拿掉（落裝置 TTS）同樣抓得到
    const unwired = [{ scope: 'k1-01', kind: 'sentence', text: '左手上，右手下', cls: 'C', judge: '' }];
    unwired[0].judge = judgeRow(unwired[0], teacherFiles);
    expect(unwired[0].judge).toBe('tts');
    expect(findWireable(unwired, entries, teacherFiles)).toHaveLength(1);
  });
});

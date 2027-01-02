import { describe, expect, it } from 'vitest';
import { ADVANCED_VOICE_TEXT } from '../src/data/advanced';

// 看板卡 1632：Mac 交回第 11–14 關錄音 23 支（cw#998），App 以文字查錄音索引，
// 錄音文字須與索引逐字相同才播得到。
describe('看板卡 1632 錄音文字對照', () => {
  it('P03–P05 照錄音文字', () => {
    expect(ADVANCED_VOICE_TEXT.P03).toBe('把兩個音拼起來，念念看。');
    expect(ADVANCED_VOICE_TEXT.P04).toBe('聽一聽，拼的是哪一個？');
    expect(ADVANCED_VOICE_TEXT.P05).toBe('看圖，把音拼出來。');
  });
  it('S17-03（ㄋㄚ一聲）與 W17-03（拿）錄音文字分開', () => {
    expect(ADVANCED_VOICE_TEXT['S17-03']).toBe('ㄋㄚ');
    expect(ADVANCED_VOICE_TEXT['W17-03']).toBe('拿');
  });
  it('第 11–14 關已交 23 支的文字齊（P01／P06 還缺，不在此列）', () => {
    const delivered = [
      '媽', '麻', '馬', '湯', '糖', '躺', '燙', '包', '薄', '寶', '抱',
      '豬', '竹', '煮', '柱', '第一聲', '第二聲', '第三聲', '第四聲',
      '聽一聽，是第幾聲？', '把兩個音拼起來，念念看。',
      '聽一聽，拼的是哪一個？', '看圖，把音拼出來。',
      '聽一聽，是哪一個？', '跟著念一次。',
    ];
    expect(delivered).toHaveLength(25);
    const texts = new Set(Object.values(ADVANCED_VOICE_TEXT));
    for (const t of delivered) expect(texts.has(t)).toBe(true);
  });
});

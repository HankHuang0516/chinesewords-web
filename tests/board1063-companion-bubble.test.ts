import { describe, expect, it } from 'vitest';
import {
  companionBubbleLine,
  companionLines,
  lineCategoryAudio,
  type CompanionRole,
  type LineCategory,
} from '../src/speech/companions';

// 看板 #1063：泡泡上的字和念出來的話不一樣——只顯示有錄音的句子。
// 每位角色只有 6 個錄音檔（01～06），台詞目錄約 160 句大多沒錄音；
// 泡泡顯示的句子必須就是點下去播的那句，5 位角色 × 9 分類全數對照。
describe('看板 #1063 泡泡顯示＝錄音句', () => {
  const categories = Object.keys(lineCategoryAudio) as LineCategory[];
  it('5 位角色 × 9 分類：顯示字＝該錄音檔的台詞', () => {
    expect(categories).toHaveLength(9);
    for (const role of Object.keys(companionLines) as CompanionRole[]) {
      for (const category of categories) {
        const bubble = companionBubbleLine(role, category);
        const audio = lineCategoryAudio[category];
        expect(bubble.text).toBe(companionLines[role][audio]);
        expect(bubble.file).toBe(
          `companions/${role}/${String(audio + 1).padStart(2, '0')}.mp3.b64`,
        );
      }
    }
  });
});

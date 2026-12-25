import { expect, test } from 'vitest';
import { companionLines, lineCatalog } from '../src/speech/companions';

// 看板 #1058：寫完/答對後（correct）與答錯後（wrong1）播的台詞，
// 不得是「換你…」這類輪到小朋友上場的邀請句——小朋友已經寫完了。
// 上場邀請句只能放在開始前（greeting/prompt）。負控：把 aju correct
// 舊句「換你試試看！」放回去，本測試必須紅。
const TURN_INVITE = /換你|換我|輪到你|你來試試看/;

test('companionLines 鼓勵類（02，sayFeedback correct）無上場邀請句', () => {
  for (const [role, lines] of Object.entries(companionLines)) {
    expect(lines[1], `${role} correct: ${lines[1]}`).not.toMatch(TURN_INVITE);
  }
});

test('lineCatalog correct／wrong1 無上場邀請句', () => {
  for (const [role, cats] of Object.entries(lineCatalog)) {
    for (const cat of ['correct', 'wrong1'] as const) {
      for (const line of cats[cat] ?? []) {
        expect(line, `${role} ${cat}: ${line}`).not.toMatch(TURN_INVITE);
      }
    }
  }
});

test('aju correct 是寫完後的鼓勵句', () => {
  expect(companionLines.aju[1]).toBe('你寫得很認真！');
});

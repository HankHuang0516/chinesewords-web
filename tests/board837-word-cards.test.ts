import { expect, test } from 'vitest';
import { checkLesson } from '../scripts/check-word-cards.mjs';

// 看板 #837：拼詞要是真的詞——含該字、兩詞不同、在 word-known 裡。
test('切碎的詞、配錯字的詞、兩詞一樣都要 FAIL，真的詞 PASS', () => {
  const known = new Set(['筆尖', '尖端', '所謂']);
  const bad = checkLesson('nani-g3-a-l04', {
    chars: [
      { char: '尖', words: [{ w: '的尖' }, { w: '尖端' }] },
      { char: '秉', words: [{ w: '所謂' }, { w: '所謂' }] },
    ],
  }, known);
  expect(bad).toHaveLength(3);
  const good = checkLesson('nani-g3-a-l04', {
    chars: [{ char: '尖', words: [{ w: '筆尖' }, { w: '尖端' }] }],
  }, known);
  expect(good).toEqual([]);
});

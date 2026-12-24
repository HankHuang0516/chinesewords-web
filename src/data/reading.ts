import type { RubyChar } from './types';

/** 這個詞裡，生字念的音跟字卡不一樣（字卡「背 ㄅㄟˋ」、詞「背書包 ㄅㄟ」）就回詞裡的音；一樣回 null。
 *  同一個字在詞裡出現兩次，只要有一次一樣就算一樣。 */
export function otherReadingIn(ruby: readonly RubyChar[], char: string, cardZhuyin: string): string | null {
  const readings = ruby.filter((r) => r.c === char && r.z).map((r) => r.z as string);
  return readings.length === 0 || readings.includes(cardZhuyin) ? null : readings[0];
}

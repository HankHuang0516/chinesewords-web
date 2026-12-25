import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const src = readFileSync('src/speech/say.ts', 'utf8');
describe('看板 #1060 選錯三段不中斷', () => {
  it('sayWrongCard 三段皆 noFallback，不走裝置 TTS 卡住', () => {
    expect(src).toContain("textPart('這個是', undefined, true)");
    expect(src).toContain('textPart(charSay, undefined, true)');
    expect(src).toContain('textPart(retry, undefined, true)');
  });
  it('utter 有 watchdog，onend 不觸發也會往下', () => {
    expect(src).toContain('setTimeout(done, 3500)');
  });
});

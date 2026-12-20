// 看板 #644：小貓・貓/雨傘・傘錯調修復後，索引兩筆指向 .mp3.b64 實檔，
// 且 base64 解碼後是 MP3（ID3 檔頭）。接線再錯位（指向不存在的檔）就失敗。
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

interface VoiceIndex {
  version: string;
  files: Record<string, string>;
}

const index = JSON.parse(
  readFileSync(join(process.cwd(), 'public/voice/bpmf/index.json'), 'utf8'),
) as VoiceIndex;

describe('看板 #644 ㄅㄆㄇ錯調2字語音接線', () => {
  it('小貓/雨傘指向存在的 .mp3.b64 實檔且解碼為 MP3', () => {
    const want: Record<string, string> = {
      '小貓': 'bpmf/bpmf-0009.mp3.b64',
      '雨傘': 'bpmf/bpmf-0035.mp3.b64',
    };
    for (const [text, path] of Object.entries(want)) {
      expect(index.files[text]).toBe(path);
      const file = join(process.cwd(), 'public/voice', path);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
      const decoded = Buffer.from(readFileSync(file, 'utf8').trim(), 'base64');
      expect(decoded.subarray(0, 3).toString('latin1')).toBe('ID3');
      expect(decoded.length).toBeGreaterThan(5000);
    }
  });
});

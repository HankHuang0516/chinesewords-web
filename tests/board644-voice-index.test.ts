// 看板 #644：小貓・貓/雨傘・傘錯調修復。索引兩筆指向解碼後 .mp3 實檔
//（#592 教訓：索引指向實際入口）；.mp3.b64 是 connector 推不了二進位的
// 來源檔，合併時執行器 assets.decode 解成 .mp3。本測試守：索引指向 .mp3、
// 且 .b64 來源存在並解碼為 MP3（ID3 檔頭），接線錯位就失敗。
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
  it('小貓/雨傘索引指向 .mp3，.mp3.b64 來源解碼為 MP3', () => {
    const want: Record<string, string> = {
      '小貓': 'bpmf/bpmf-0009.mp3',
      '雨傘': 'bpmf/bpmf-0035.mp3',
    };
    for (const [text, path] of Object.entries(want)) {
      expect(index.files[text]).toBe(path);
      const source = join(process.cwd(), 'public/voice', `${path}.b64`);
      expect(existsSync(source)).toBe(true);
      expect(statSync(source).size).toBeGreaterThan(0);
      const decoded = Buffer.from(readFileSync(source, 'utf8').trim(), 'base64');
      expect(decoded.subarray(0, 3).toString('latin1')).toBe('ID3');
      expect(decoded.length).toBeGreaterThan(5000);
    }
  });
});

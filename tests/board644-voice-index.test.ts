// 看板 #644：小貓・貓/雨傘・傘錯調修復。索引兩筆指向 .mp3 實檔
//（#592 教訓：索引指向實際入口）。音檔以 .mp3.b64 來源提交（connector
// 推不了二進位），合併時執行器 assets.decode 解成 .mp3 並移除 .b64；
// 解碼前後兩種狀態都必須守住實際入口：.mp3 實檔存在且為 MP3（ID3
// 檔頭），或 .mp3.b64 來源解碼為 MP3。兩者皆無或檔頭錯就失敗。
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
  it('小貓/雨傘索引指向 .mp3，實檔或 .b64 來源為 MP3', () => {
    const want: Record<string, string> = {
      '小貓': 'bpmf/bpmf-0009.mp3',
      '雨傘': 'bpmf/bpmf-0035.mp3',
    };
    for (const [text, path] of Object.entries(want)) {
      expect(index.files[text]).toBe(path);
      const file = join(process.cwd(), 'public/voice', path);
      const source = `${file}.b64`;
      const decoded = existsSync(file)
        ? readFileSync(file)
        : existsSync(source)
          ? Buffer.from(readFileSync(source, 'utf8').trim(), 'base64')
          : null;
      expect(decoded, `${text} -> ${path} 實檔與 .b64 來源皆不存在`).not.toBeNull();
      expect(decoded!.subarray(0, 3).toString('latin1')).toBe('ID3');
      expect(decoded!.length).toBeGreaterThan(5000);
      if (existsSync(file)) {
        expect(statSync(file).size).toBe(decoded!.length);
      }
    }
  });
});

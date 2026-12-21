// 看板 #753：錯調 1 筆修復接線。bpmf 一筆索引指向 .mp3 實檔
//（#592 教訓；.mp3.b64 來源合併時 assets.decode 解成 .mp3 並移除 .b64，
// 解碼前後兩種狀態都守實際入口）。
// 兩者皆無或檔頭錯就失敗。
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function mp3Bytes(file: string): Buffer | null {
  if (existsSync(file)) return readFileSync(file);
  if (existsSync(`${file}.b64`)) {
    return Buffer.from(readFileSync(`${file}.b64`, 'utf8').trim(), 'base64');
  }
  return null;
}

describe('看板 #753 錯調1筆語音接線', () => {
  it('bpmf 一筆索引指向 .mp3，實檔或 .b64 來源為 MP3', () => {
    const index = JSON.parse(
      readFileSync(join(process.cwd(), 'public/voice/bpmf/index.json'), 'utf8'),
    ) as { version: string; files: Record<string, string> };
    expect(index.version).toBe('bpmf-753fix1');
    expect(index.files['心用完了，沒關係！再挑戰一次']).toBe('bpmf/bpmf-0045.mp3');
    const decoded = mp3Bytes(
      join(process.cwd(), 'public/voice/bpmf/bpmf-0045.mp3'),
    );
    expect(decoded, 'bpmf-0045 實檔與 .b64 來源皆不存在').not.toBeNull();
    expect(decoded!.subarray(0, 3).toString('latin1')).toBe('ID3');
    expect(decoded!.length).toBeGreaterThan(5000);
  });

});

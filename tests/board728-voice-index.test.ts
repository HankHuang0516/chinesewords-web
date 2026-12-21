// 看板 #728：錯調 12 筆修復接線。bpmf 兩筆索引指向 .mp3 實檔
//（#592 教訓；.mp3.b64 來源合併時 assets.decode 解成 .mp3 並移除 .b64，
// 解碼前後兩種狀態都守實際入口）；圓圓十筆維持 .mp3.b64 檔名覆寫內容，
// 版本參數 bump 到 v=106 避免舊快取。兩者皆無或檔頭錯就失敗。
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

describe('看板 #728 錯調12筆語音接線', () => {
  it('bpmf 兩筆索引指向 .mp3，實檔或 .b64 來源為 MP3', () => {
    const index = JSON.parse(
      readFileSync(join(process.cwd(), 'public/voice/bpmf/index.json'), 'utf8'),
    ) as { version: string; files: Record<string, string> };
    expect(index.version).toBe('bpmf-753fix1');
    const want: Record<string, string> = {
      '心用完了，沒關係！再挑戰一次': 'bpmf/bpmf-0045.mp3',
      '答對了！哥哥的ㄍ': 'bpmf/bpmf-0098.mp3',
    };
    for (const [text, path] of Object.entries(want)) {
      expect(index.files[text]).toBe(path);
      const decoded = mp3Bytes(join(process.cwd(), 'public/voice', path));
      expect(decoded, `${text} -> ${path} 實檔與 .b64 來源皆不存在`).not.toBeNull();
      expect(decoded!.subarray(0, 3).toString('latin1')).toBe('ID3');
      expect(decoded!.length).toBeGreaterThan(5000);
    }
  });

  it('圓圓十筆 .mp3.b64 解碼為 MP3，版本 v=106', () => {
    const slugs = [
      'correct-01', 'correct-05', 'ending-03', 'greeting-01', 'greeting-02',
      'rest-01', 'rest-03', 'wrong1-05', 'wrong2-03', 'wrong2-05',
    ];
    for (const slug of slugs) {
      const file = join(
        process.cwd(),
        `public/voice/companions/yuanyuan/${slug}.mp3.b64`,
      );
      expect(existsSync(file), `${slug}.mp3.b64 不存在`).toBe(true);
      const decoded = Buffer.from(readFileSync(file, 'utf8').trim(), 'base64');
      expect(decoded.subarray(0, 3).toString('latin1')).toBe('ID3');
      expect(decoded.length).toBeGreaterThan(5000);
    }
    const yu = JSON.parse(
      readFileSync(
        join(process.cwd(), 'public/voice/companions/yuanyuan/index.json'),
        'utf8',
      ),
    ) as { version: string };
    expect(yu.version).toBe('106');
    const say = readFileSync(join(process.cwd(), 'src/speech/say.ts'), 'utf8');
    expect(say).toContain('voice/companions/yuanyuan/${line.file}?v=106');
  });
});

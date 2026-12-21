// 看板 #742：錯調 3 筆修復接線。bpmf 一筆索引指向 .mp3 實檔
//（#592 教訓；.mp3.b64 來源合併時 assets.decode 解成 .mp3 並移除 .b64，
// 解碼前後兩種狀態都守實際入口）；圓圓 ending-02/hint-05 維持 .mp3.b64
// 檔名覆寫內容，版本參數 bump 到 v=105 避免舊快取（排 #740 v=104 後）。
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

describe('看板 #742 錯調3筆語音接線', () => {
  it('bpmf 一筆索引指向 .mp3，實檔或 .b64 來源為 MP3', () => {
    const index = JSON.parse(
      readFileSync(join(process.cwd(), 'public/voice/bpmf/index.json'), 'utf8'),
    ) as { version: string; files: Record<string, string> };
    expect(index.version).toBe('bpmf-742fix1');
    expect(index.files['答對了！衣服的ㄧ']).toBe('bpmf/bpmf-0052.mp3');
    const decoded = mp3Bytes(
      join(process.cwd(), 'public/voice/bpmf/bpmf-0052.mp3'),
    );
    expect(decoded, 'bpmf-0052 實檔與 .b64 來源皆不存在').not.toBeNull();
    expect(decoded!.subarray(0, 3).toString('latin1')).toBe('ID3');
    expect(decoded!.length).toBeGreaterThan(5000);
  });

  it('圓圓 ending-02/hint-05 .mp3.b64 解碼為 MP3，版本 v=105', () => {
    for (const slug of ['ending-02', 'hint-05']) {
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
    expect(yu.version).toBe('105');
    const say = readFileSync(join(process.cwd(), 'src/speech/say.ts'), 'utf8');
    expect(say).toContain('voice/companions/yuanyuan/${line.file}?v=105');
  });
});

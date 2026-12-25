// 看板 #983（中樞 #461「ㄅㄆㄇ白鵝念白挖？」）：代表詞、提示語改老師聲音，單獨念符號改接教育部錄音
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(process.cwd(), 'public/voice');
const index = JSON.parse(readFileSync(join(root, 'bpmf/index.json'), 'utf8')) as { version: string; files: Record<string, string> };
const bytes = (file: string) => { const raw = readFileSync(join(root, file)); return file.endsWith('.b64') ? Buffer.from(raw.toString('utf8').trim(), 'base64') : raw; };
// 64 kbps 固定碼率：一秒 8000 位元組
const seconds = (b: Buffer) => b.length / 8000;
const words = Object.keys(index.files).slice(0, 37);
const symbols = Object.keys(index.files).filter(k => k.startsWith('答對了！') && !k.includes('的'));

describe('看板 #983 ㄅㄆㄇ 老師聲音', () => {
  it('37 個代表詞、37 句單獨符號都在，而且每個檔都不一樣', () => {
    expect(words).toContain('白鵝'); expect(words).toHaveLength(37); expect(symbols).toHaveLength(37);
    const hashes = [...words, ...symbols].map(k => createHash('sha256').update(bytes(index.files[k])).digest('hex'));
    expect(new Set(hashes).size).toBe(74);
  });
  it('短詞不會太趕：代表詞每個至少 0.6 秒；單獨符號前有停頓，至少 1.6 秒', () => {
    for (const k of words) expect(seconds(bytes(index.files[k])), k).toBeGreaterThan(0.6);
    for (const k of symbols) expect(seconds(bytes(index.files[k])), k).toBeGreaterThan(1.6);
  });
  it('換了檔就換版本，回頭客才不會聽到舊的', () => expect(index.version).toBe('bpmf-1225b'));
});

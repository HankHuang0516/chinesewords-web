// 12/25：記憶口訣、「答對了！X的ㄅ」的注音改接教育部錄音，得到幾顆星星改老師聲音（圖卡複習以前沒有錄音，用裝置的聲音念）
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(process.cwd(), 'public/voice');
const { files } = JSON.parse(readFileSync(join(root, 'bpmf/index.json'), 'utf8')) as { files: Record<string, string> };
const seconds = (file: string) => {
  const raw = readFileSync(join(root, file));
  return (file.endsWith('.b64') ? Buffer.from(raw.toString('utf8').trim(), 'base64') : raw).length / 8000; // 64 kbps
};
const source = (file: string) => readFileSync(join(process.cwd(), 'src/screens', file), 'utf8');

describe('ㄅㄆㄇ 12/25 錄音', () => {
  it('畫面會念的「得到幾顆星星」都有錄音：測驗 0～5、圖卡 1～3', () => {
    expect(source('Quiz.tsx')).toContain('`測驗做完了，得到 ${stars} 顆星星！`');
    expect(source('PictureQuiz.tsx')).toContain('`圖卡複習做完了，得到 ${stars} 顆星星！`');
    const lines = [...[0, 1, 2, 3, 4, 5].map(n => `測驗做完了，得到 ${n} 顆星星！`), ...[1, 2, 3].map(n => `圖卡複習做完了，得到 ${n} 顆星星！`)];
    expect(lines.filter(line => !files[line] || !existsSync(join(root, files[line])))).toEqual([]);
  });
  it('注音前面有停頓：「答對了！X的ㄅ」至少 2.4 秒，口訣（念三次注音）至少 3.5 秒', () => {
    const praise = Object.keys(files).filter(k => /^答對了！.+的[ㄅ-ㄩ]$/u.test(k));
    const rhyme = Object.keys(files).filter(k => /([ㄅ-ㄩ])\1\1$/u.test(k));
    expect(praise).toHaveLength(37); expect(rhyme).toHaveLength(36);
    expect(praise.filter(k => seconds(files[k]) < 2.4)).toEqual([]);
    expect(rhyme.filter(k => seconds(files[k]) < 3.5)).toEqual([]);
  });
});

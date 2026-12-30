import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #809：畫家「張僧繇」的繇讀 ㄧㄡˊ（教育部重編國語辭典修訂本），不是 ㄧㄠˊ。
// 全站 public/content 每處 ruby 的繇都必須是 ㄧㄡˊ，產生器覆寫表也一樣。
describe('看板 #809 張僧繇注音', () => {
  it('public/content 所有繇的 ruby 都是 ㄧㄡˊ', () => {
    const bad: string[] = [];
    let total = 0;
    const walk = (o: unknown, file: string): void => {
      if (Array.isArray(o)) {
        o.forEach((v) => walk(v, file));
      } else if (o && typeof o === 'object') {
        const rec = o as Record<string, unknown>;
        if (rec.c === '繇') {
          total += 1;
          if (rec.z !== 'ㄧㄡˊ') bad.push(`${file}: 繇=${String(rec.z)}`);
        }
        Object.values(rec).forEach((v) => walk(v, file));
      }
    };
    for (const f of readdirSync('public/content').filter((x) => x.endsWith('.json'))) {
      walk(JSON.parse(readFileSync(`public/content/${f}`, 'utf8')), f);
    }
    expect(total).toBe(3);
    expect(bad).toEqual([]);
  });

  it('產生器覆寫表繇是 ㄧㄡˊ', () => {
    const tool = readFileSync('tools/board1023_apply_stories.py', 'utf8');
    expect(tool).toContain("'繇':'ㄧㄡˊ'");
    expect(tool).not.toContain("'繇':'ㄧㄠˊ'");
  });
});

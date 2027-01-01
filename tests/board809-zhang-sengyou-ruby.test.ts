import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadSharedJson } from '../scripts/shared-data.mjs';

// 看板 #809：畫家「張僧繇」的繇讀 ㄧㄡˊ（教育部重編國語辭典修訂本），不是 ㄧㄠˊ。
// 只檢查「張僧繇」這個詞：繇役、鍾繇等其他詞的繇讀 ㄧㄠˊ，不在此檢查範圍。
describe('看板 #809 張僧繇注音', () => {
  it('public/content 所有「張僧繇」的繇 ruby 都是 ㄧㄡˊ', () => {
    const bad: string[] = [];
    let total = 0;
    const walk = (o: unknown, file: string): void => {
      if (Array.isArray(o)) {
        // ruby 陣列：連續三格是張、僧、繇才算「張僧繇」
        for (let i = 0; i + 2 < o.length; i += 1) {
          const a = o[i] as Record<string, unknown> | null;
          const b = o[i + 1] as Record<string, unknown> | null;
          const c = o[i + 2] as Record<string, unknown> | null;
          if (a?.c === '張' && b?.c === '僧' && c?.c === '繇') {
            total += 1;
            if (c.z !== 'ㄧㄡˊ') bad.push(`${file}: 張僧繇=${String(c.z)}`);
          }
        }
        o.forEach((v) => walk(v, file));
      } else if (o && typeof o === 'object') {
        Object.values(o as Record<string, unknown>).forEach((v) => walk(v, file));
      }
    };
    for (const f of readdirSync('public/content').filter((x) => x.endsWith('.json'))) {
      walk(JSON.parse(readFileSync(`public/content/${f}`, 'utf8')), f);
    }
    expect(total).toBe(3);
    expect(bad).toEqual([]);
  });

  it('詞彙覆寫表「張僧繇」是 ㄓㄤ.ㄙㄥ.ㄧㄡˊ', () => {
    const overrides = loadSharedJson('data/ruby-word-overrides.json') as Record<string, string>;
    expect(overrides['張僧繇']).toBe('ㄓㄤ.ㄙㄥ.ㄧㄡˊ');
  });
});

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Char = { char: string; hanziWriter?: { medians: number[][][] } };
const read = (path: string) => readFileSync(path, 'utf8');

describe('筆順資料來源', () => {
  it('字庫不放筆順，抽字庫的工具也不帶進來', () => {
    const chars = (JSON.parse(read('data/k1-lessons.json')) as { lessons: { chars: Char[] }[] }).lessons.flatMap((l) => l.chars);
    expect(chars).toHaveLength(74);
    expect(chars.filter((c) => 'hanziWriter' in c)).toEqual([]);
    expect(read('tools/extract_k1.py')).not.toMatch(/SRAW|OLRAW|medians|\/strokes\//);
  });
  it('課檔的筆順都不是那份沒有授權條款的資料（座標都落在 4 的倍數格）', () => {
    const chars = readdirSync('public/content').filter((f) => f !== 'index.json')
      .flatMap((f) => (JSON.parse(read(`public/content/${f}`)) as { chars: Char[] }).chars);
    const old = ({ hanziWriter }: Char) => {
      const points = hanziWriter!.medians.flat();
      return points.filter(([x, y]) => x % 4 === 0 && (900 - y) % 4 === 0).length * 2 > points.length;
    };
    expect(chars).toHaveLength(37);
    expect(chars.filter(old).map((c) => c.char)).toEqual([]);
  });
});

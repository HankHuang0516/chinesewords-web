// 看板 #1060 Dot 退回：缺音盤查對帳守衛。
// 2,268 字逐字處置三類加總未解釋 0；跨課候選不得直接當通過。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const lines = readFileSync('docs/voice/board1060-missing-disposition.csv', 'utf8').trim().split('\n');
const header = lines[0].split(',');
const rows = lines.slice(1).map((line) => {
  const cells = line.split(',');
  return Object.fromEntries(header.map((h, i) => [h, cells[i] ?? '']));
});

describe('看板 #1060 缺音盤查對帳', () => {
  it('2268 字三類處置加總未解釋 0，次數 45810', () => {
    expect(rows).toHaveLength(2268);
    const by = (d: string) => rows.filter((r) => r['處置'] === d);
    expect(by('可用候選待人工確認')).toHaveLength(205);
    expect(by('同音不同讀法待人工判')).toHaveLength(24);
    expect(by('需補錄')).toHaveLength(2039);
    expect(205 + 24 + 2039).toBe(2268);
    expect(rows.reduce((n, r) => n + Number(r['出現次數']), 0)).toBe(45810);
    // 1965 是拼句單入口缺字數；聯集 2268＝拼句1965＋拼詞獨有294＋小測驗/拼詞8＋小測驗獨有1。
    expect(rows.filter((r) => Number(r['拼句']) > 0)).toHaveLength(1965);
    expect(rows.filter((r) => Number(r['拼詞']) > 0)).toHaveLength(1731);
    expect(rows.filter((r) => Number(r['小測驗']) > 0)).toHaveLength(295);
  });

  it('候選列有候選檔與待人工確認註記，需補錄列無候選', () => {
    for (const r of rows) {
      if (r['處置'] === '需補錄') {
        expect(r['候選檔']).toBe('');
        expect(r['備註']).toContain('交Mac');
      } else {
        expect(r['候選檔']).not.toBe('');
        expect(r['備註']).toContain('人工');
      }
    }
    const yi = rows.find((r) => r['字'] === '一')!;
    expect(yi['處置']).toBe('可用候選待人工確認');
    expect(yi['候選錄音key']).toContain('一，一個的一');
    const da = rows.find((r) => r['字'] === '大')!;
    expect(da['處置']).toBe('同音不同讀法待人工判');
  });
});

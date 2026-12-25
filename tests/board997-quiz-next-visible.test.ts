import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
describe('看板 #997 國小測驗選項不擠第二排', () => {
  it('窄手機選項列不換行、卡片等分縮放', () => {
    const css = read('../src/screens/clay-r2-quiz.css');
    expect(css).toContain('#root .clay-r2-quiz .tile-board .tray { flex-wrap: nowrap;');
    expect(css).toContain('width: min(var(--r2-tile), calc((100% - 24px) / 4));');
    expect(css).toContain('#root .clay-r2-quiz .tile-board .tile > .ruby { zoom: .52; }');
  });
});

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { promptSize } from '../src/screens/Quiz';

// 看板 #1032：6 字題在 390×844 排兩行，原本 s 級大圖把「點我聽／下一題」擠出首屏。
describe('board1032 quiz 6-char prompt size', () => {
  it('6 字是 m（跟 7–10 字一樣縮題圖），5 字仍 s', () => {
    expect(promptSize(5)).toBe('s');
    expect(promptSize(6)).toBe('m');
    expect(promptSize(7)).toBe('m');
    expect(promptSize(10)).toBe('m');
    expect(promptSize(11)).toBe('l');
    expect(promptSize(13)).toBe('xl');
  });
  it('data-long-prompt 門檻含 6 字', () => {
    const src = readFileSync(new URL('../src/screens/Quiz.tsx', import.meta.url), 'utf8');
    expect(src).toContain('data-long-prompt={item.ruby.length >= 6}');
  });
  it('全站 6 格題盤點：照課檔算處數與去重題數，全部走 m', () => {
    const dir = new URL('../public/content/', import.meta.url);
    let total = 0;
    const uniq = new Set<string>();
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.json')) continue;
      const d = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
      for (const q of d.quizzes ?? []) {
        for (const it of q.items ?? []) {
          if (it.ruby?.length === 6) {
            total += 1;
            uniq.add(`${d.id}/${it.sentence}/${it.blank}`);
            expect(promptSize(it.ruby.length)).toBe('m');
          }
        }
      }
    }
    expect(total).toBeGreaterThan(0);
    expect(uniq.size).toBeGreaterThan(0);
    expect(uniq.size).toBeLessThanOrEqual(total);
  });
});

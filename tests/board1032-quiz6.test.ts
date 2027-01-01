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
  it('全站 6 格題盤點：兩種算法照課檔算處數與去重題數要一致，全部走 m', () => {
    const dir = new URL('../public/content/', import.meta.url);
    // 算法一：照 quizzes[].items[] 結構走
    const byQuiz: string[] = [];
    // 算法二（獨立預期）：遞迴走完整份 JSON，找所有 ruby 6 格且有 sentence/blank 的題目物件，
    // 不靠 quizzes/items 巢狀結構；兩邊處數、去重題數、逐題清單都要一樣，
    // 題目被藏到別的巢狀層或漏算都會紅。題數本身不減少由 check-content 守
    // （每組 >=5 題、quizzes 組數 == groups 組數），這支不寫死總數。
    const byWalk: string[] = [];
    const walk = (v: unknown, id: string): void => {
      if (Array.isArray(v)) return v.forEach((x) => walk(x, id));
      if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (Array.isArray(o.ruby) && o.ruby.length === 6 && 'sentence' in o && 'blank' in o) {
          byWalk.push(`${id}/${o.sentence}/${o.blank}`);
        }
        // quizBank 是 quizzes 的衍生複本，同一題會再出現一次，不重複算
        Object.entries(o).forEach(([k, x]) => { if (k !== 'quizBank') walk(x, id); });
      }
    };
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.json')) continue;
      const d = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
      for (const q of d.quizzes ?? []) {
        for (const it of q.items ?? []) {
          if (it.ruby?.length === 6) {
            byQuiz.push(`${d.id}/${it.sentence}/${it.blank}`);
            expect(promptSize(it.ruby.length)).toBe('m');
          }
        }
      }
      walk(d, d.id);
    }
    expect(byQuiz.length).toBeGreaterThan(0);
    expect(byQuiz.length).toBe(byWalk.length);
    expect(new Set(byQuiz).size).toBe(new Set(byWalk).size);
    expect([...byQuiz].sort()).toEqual([...byWalk].sort());
  });
});

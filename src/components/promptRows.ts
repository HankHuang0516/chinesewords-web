import type { RubyChar } from '../data/types';

/** 手機上句子排幾行：6 個字以內同一行、12 個字以內兩行、更長三行。 */
export const promptLines = (length: number) => (length > 12 ? 3 : length > 6 ? 2 : 1);
/** 平板、電腦：13 個字以內一行，更長兩行。 */
export const promptWideLines = (length: number) => (length > 13 ? 2 : 1);

const CLOSING = /^[，。！？、；：」』）…]/; // 不可以在一行的開頭
const OPENING = /^[「『（]/; // 不可以在一行的最後
const MARK = /^[，。！？、；：」』）…「『（]/; // 沒有注音，比較窄

/**
 * 句子在哪幾個字前面換行：每一行的寬度盡量一樣，逗號後面優先換；
 * 標點不跑到行首，也不會只剩一個字自己一行。
 */
export function promptBreaks(ruby: readonly RubyChar[], blank: number, lines: number): number[] {
  if (lines < 2) return [];
  const weight = ruby.map((r, i) => (i === blank ? 1.4 : MARK.test(r.c) ? 0.6 : 1));
  const can = (at: number) => !CLOSING.test(ruby[at].c) && !OPENING.test(ruby[at - 1].c);
  let best: { cost: number; at: number[] } = { cost: Infinity, at: [] };
  const walk = (from: number, left: number, widest: number, commas: number, at: number[]) => {
    if (left === 1) {
      const last = ruby.length - from < 2 ? Infinity : weight.slice(from).reduce((a, b) => a + b, 0);
      const cost = Math.max(widest, last) - commas;
      if (cost < best.cost - 1e-9) best = { cost, at };
      return;
    }
    let width = weight[from];
    for (let next = from + 1; next < ruby.length; next++) {
      if (next - from >= 2 && can(next)) {
        walk(next, left - 1, Math.max(widest, width), commas + (next - 1 !== blank && CLOSING.test(ruby[next - 1].c) ? 1 : 0), [...at, next]);
      }
      width += weight[next];
    }
  };
  walk(0, lines, 0, 0, []);
  return best.at;
}

/** 最寬的一行有幾個字：有空格的那一行（不算空格）和沒有空格的行分開算，字的大小照這個決定。標點沒有注音，算 0.6 個字。 */
export function promptRowSizes(ruby: readonly RubyChar[], blank: number, breaks: readonly number[]): { withBlank: number; others: number } {
  const edges = [0, ...breaks, ruby.length];
  let withBlank = 1, others = 1;
  for (let i = 0; i < edges.length - 1; i++) {
    let size = 0;
    for (let at = edges[i]; at < edges[i + 1]; at++) if (at !== blank) size += MARK.test(ruby[at].c) ? 0.6 : 1;
    if (blank >= edges[i] && blank < edges[i + 1]) withBlank = Math.max(1, size);
    else others = Math.max(others, size);
  }
  return { withBlank: Math.round(withBlank * 10) / 10, others: Math.round(others * 10) / 10 };
}

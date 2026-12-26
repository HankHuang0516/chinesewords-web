/**
 * 一句話要換行時，行數不變，每一行盡量一樣長，最後一行不會只剩一個字。
 * widths：每一塊（一個字，後面跟著的標點算同一塊）的寬度；joined[i]：第 i 塊和下一塊是同一個詞，盡量不拆開。
 * 回傳每一行有幾塊。以詞換行會多出一行、或最後一行只剩一個字時，才在詞裡換。
 */
export function balanceRows(widths: number[], gap: number, room: number, joined: boolean[]): number[] {
  const n = widths.length;
  if (n === 0) return [];
  const sums = [0];
  for (const w of widths) sums.push(sums[sums.length - 1] + w);
  const width = (from: number, to: number) => sums[to] - sums[from] + gap * (to - from - 1);
  const best = (free: boolean) => {
    const cost: { rows: number; score: number; from: number }[] = [{ rows: 0, score: 0, from: 0 }];
    for (let end = 1; end <= n; end++) {
      cost[end] = { rows: Infinity, score: Infinity, from: end - 1 };
      if (!free && end < n && joined[end - 1]) continue;
      for (let from = end - 1; from >= 0; from--) {
        const w = width(from, end);
        if (w > room + 0.5 && from < end - 1) break;
        if (cost[from].rows === Infinity) continue;
        const rows = cost[from].rows + 1;
        // 最後一行只有一個字要避開；一樣平均時下面那行長一點
        const alone = end === n && from === n - 1 && n > 1 ? room * room : 0;
        const score = cost[from].score + w * w + alone;
        if (rows < cost[end].rows || (rows === cost[end].rows && score <= cost[end].score)) cost[end] = { rows, score, from };
      }
    }
    return cost;
  };
  const free = best(true);
  const words = best(false);
  const lonely = (rows: typeof words) => rows[n].rows > 1 && rows[n].from === n - 1;
  const use = words[n].rows > free[n].rows || (lonely(words) && !lonely(free)) ? free : words;
  const rows: number[] = [];
  for (let end = n; end > 0; end = use[end].from) rows.unshift(end - use[end].from);
  return rows;
}

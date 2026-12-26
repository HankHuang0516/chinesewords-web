type Plan = { split: number; score: number; from: number };

/**
 * 一句話要換行時，每一行盡量一樣長，不把詞拆成兩行，最後一行不會只剩一個字。
 * widths：每一塊（一個字，後面跟著的標點算同一塊）的寬度；joined[i]：第 i 塊和下一塊是同一個詞。
 * hang[i]：這一塊排在行尾時，尾巴的標點可以伸出去多少（標點的字小小的在格子中間，右邊是空的）。
 * most：最多幾行。行數用最少的；那樣會拆到詞、而多一行就不用拆時，多用一行。
 * spare：怎麼排都會拆到詞時，字距收成 0、左右再借 spare 試一次（差幾 px 就不必拆詞）；還是會拆就照原本的排。
 * 回傳每一行有幾塊。
 */
export function balanceRows(widths: number[], gap: number, room: number, joined: boolean[], hang: number[] = [], most = 5, spare = 0): number[] {
  const n = widths.length;
  if (n === 0) return [];
  const sums = [0];
  for (const w of widths) sums.push(sums[sums.length - 1] + w);
  // table[行數][到第幾塊]：先比拆了幾個詞，再比平不平均（一樣平均時下面那行長一點）
  const table: (Plan | undefined)[][] = [[{ split: 0, score: 0, from: 0 }]];
  const add = () => {
    const last = table[table.length - 1];
    const next: (Plan | undefined)[] = [];
    for (let end = 1; end <= n; end++) {
      for (let from = end - 1; from >= 0; from--) {
        const w = sums[end] - sums[from] + gap * (end - from - 1) - (hang[end - 1] ?? 0);
        if (w > room + 0.5 && from < end - 1) break;
        const before = last[from];
        if (!before) continue;
        const plan = { split: before.split + (end < n && joined[end - 1] ? 1 : 0), score: before.score + w * w, from };
        const old = next[end];
        if (!old || plan.split < old.split || (plan.split === old.split && plan.score <= old.score)) next[end] = plan;
      }
    }
    table.push(next);
    return next[n];
  };
  let plan: Plan | undefined;
  while (!plan) plan = add();
  let rows = table.length - 1;
  // 以詞換行最後剩一個字，不如拆一個詞；兩種都不要，就多用一行
  const lonely = (p: Plan) => rows > 1 && p.from === n - 1;
  if (lonely(plan)) plan = withoutLonely(table[rows - 1]) ?? plan;
  if ((plan.split > 0 || lonely(plan)) && rows < most) {
    const more = add();
    const fits = more && more.from === n - 1 ? withoutLonely(table[rows]) : more;
    if (fits && fits.split === 0) { plan = fits; rows += 1; }
  }
  if (plan.split > 0 && gap > 0) {
    const tight = balanceRows(widths, 0, room + spare, joined, hang, most);
    let end = 0;
    if (tight.slice(0, -1).every((count) => !joined[(end += count) - 1])) return tight;
  }
  const counts: number[] = [n - plan.from];
  for (let end = plan.from, k = rows - 1; end > 0; k--) {
    const { from } = table[k][end]!;
    counts.unshift(end - from);
    end = from;
  }
  return counts;

  function withoutLonely(before: (Plan | undefined)[]): Plan | undefined {
    let best: Plan | undefined;
    for (let from = n - 2; from >= 0; from--) {
      const w = sums[n] - sums[from] + gap * (n - from - 1) - (hang[n - 1] ?? 0);
      if (w > room + 0.5) break;
      const p = before[from];
      if (p && (!best || p.split < best.split || (p.split === best.split && p.score + w * w <= best.score))) best = { split: p.split, score: p.score + w * w, from };
    }
    return best;
  }
}

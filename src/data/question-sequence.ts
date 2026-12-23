/**
 * 看板 #905：同一輪不重複出同一題、相鄰兩題不同題。
 *
 * 題目多半照課程資料順序出（不是隨機抽），重複來自資料本身：
 * 例如 k1-01「拍」拼詞最後一詞「拍一拍」＝拼句第一句「拍一拍」，
 * 跨關卡沒人比對上一題，孩子就連做兩次同一題。
 * 這裡以題目「內容」識別（不只看索引）：exactKey 相同視為同一題只留第一筆；
 * promptKey 相同（同句不同空格）不刪題、只重排到不相鄰。
 * 邊界：只剩 1 題就出那 1 題（不無限迴圈）；2 題同 prompt 無法避相鄰時
 * exact 去重後只剩 1 題。avoidWrap 讓重做一輪的第一題也不同於上一輪最後一題。
 */
export function dedupeQuestions<T>(items: readonly T[], exactKey: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = exactKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function arrangeNoAdjacent<T>(
  items: readonly T[],
  promptKey: (item: T) => string,
  previousKey?: string,
): T[] {
  // 同 prompt 分桶、每次先拿剩最多的非上一題，避免同句佔多數時尾端被迫相鄰。
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const key = promptKey(item);
    buckets.set(key, [...(buckets.get(key) ?? []), item]);
  }
  // 只剩 1 種 prompt（如圖卡只剩 1 符號、兩種題型）：無法避相鄰，
  // 具名例外照出全部（exact 已去重），不捨題。
  if (buckets.size === 1) return [...items];
  const out: T[] = [];
  let last = previousKey;
  for (;;) {
    let bestKey: string | undefined;
    let bestCount = 0;
    for (const [key, bucket] of buckets) {
      if (key !== last && bucket.length > bestCount) {
        bestKey = key;
        bestCount = bucket.length;
      }
    }
    if (bestKey === undefined) break;
    const picked = buckets.get(bestKey)!.shift()!;
    out.push(picked);
    last = bestKey;
  }
  // 只剩同 prompt 的過剩題（同句不同空格佔絕大多數）：相鄰絕不同題優先，
  // 過剩的同題本輪不出（exact 同題已先去重，這裡是同句異空格的過剩量）。
  // 只剩 1 種 prompt 且 previousKey 相同（題庫只剩該題）時照出 1 題，不卡住。
  if (out.length === 0 && items.length > 0) out.push(items[0]);
  // 重洗牌／重做邊界：第一題不得等於最後一題。同 prompt 佔一半以上時
  // 首尾必同題，捨棄尾端過剩同題保邊界（同句異空格的過剩量，本輪不出）。
  while (out.length > 2 && promptKey(out[0]) === promptKey(out[out.length - 1])) out.pop();
  return out;
}

export function questionSequence<T>(
  items: readonly T[],
  exactKey: (item: T) => string,
  promptKey: (item: T) => string = exactKey,
  previousKey?: string,
): T[] {
  return arrangeNoAdjacent(dedupeQuestions(items, exactKey), promptKey, previousKey);
}

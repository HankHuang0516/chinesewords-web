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
  // 穩定排序：盡量照課程資料原順序出題，只在下一題會與上一題同 prompt 時，
  // 才把後面第一題不同 prompt 的題目提前（被跳過的題目下一輪再出）。
  // 不要用分桶重排整組：那會把同句佔多數的題目整批搬到最前面，
  // 打亂課程順序，也讓照原順序走的稽核／E2E 對不上現題（cw#510 CI 紅）。
  const remaining = [...items];
  const out: T[] = [];
  let last = previousKey;
  for (;;) {
    const idx = remaining.findIndex((item) => promptKey(item) !== last);
    if (idx === -1) break;
    const [picked] = remaining.splice(idx, 1);
    out.push(picked);
    last = promptKey(picked);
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

/**
 * CharFlow 跨關去重（拼詞→拼句）：只有真的照流程做完拼詞關才濾掉
 * 與拼詞同文的拼句。直接跳進拼句（地圖點選／深連結／筆順跳拼句／
 * 拼詞未做完就跳拼句）時上一題不是拼詞，不套跨關去重——否則
 * k1-01「拍」拼句只剩「拍一拍」被濾光、整關空白（cw#510 ipad e2e 紅）。
 * enteredAtSentence 只看首次 mount 不夠：同一 CharFlow 內換 step
 * （hash 跳關）不會 remount，必須以「是否照流程做完拼詞」為準。
 */
export function flowSentences<T>(
  sentences: readonly T[],
  sentenceText: (item: T) => string,
  wordTexts: ReadonlySet<string>,
  flowedThroughWords: boolean,
): T[] {
  const deduped = dedupeQuestions(sentences, sentenceText);
  if (!flowedThroughWords) return deduped;
  return deduped.filter((item) => !wordTexts.has(sentenceText(item)));
}

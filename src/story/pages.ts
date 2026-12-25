/** 故事文字的一段：從哪裡開始（相對文字最上面）、多高。 */
export interface TextPart { top: number; height: number; chars?: number }

/** 把量到的字排成一列一列：上緣差不到半個字高就是同一列。 */
export function rowsOf<T extends { top: number; bottom: number; chars?: number }>(
  boxes: readonly T[],
): { top: number; bottom: number; chars?: number }[] {
  const rows: { top: number; bottom: number; chars?: number }[] = [];
  for (const box of [...boxes].sort((a, b) => a.top - b.top)) {
    const row = rows[rows.length - 1];
    if (row && box.top < (row.top + row.bottom) / 2) {
      row.bottom = Math.max(row.bottom, box.bottom);
      if (box.chars !== undefined) row.chars = (row.chars ?? 0) + box.chars;
    } else rows.push({ top: box.top, bottom: box.bottom, ...(box.chars !== undefined ? { chars: box.chars } : {}) });
  }
  return rows;
}

/** 錄音進度（0..1）落在第幾段：starts 是每段起始字數佔整頁的比例。
 *  看板 #1019：照錄音進度自動換段，孩子手動翻過就不再自動換（Storybook 把關）。 */
export function partForProgress(starts: readonly number[], progress: number): number {
  let part = 0;
  for (let i = 1; i < starts.length; i++) if (progress >= starts[i]) part = i;
  return part;
}

/** 書頁放不下整頁文字時，一段放幾列就翻頁，不會切到半列。放得下就只有一段。
 *  看板 #1003：最後一段太短（只剩一列「唱歌。」）時書本空一大塊，把最後
 *  兩段平均重新分（5/1→3/3、3/1→2/2），挪列後最後一段仍要放得進書頁。
 *  窗高維持本段高度：拉高窗置中會讓上一／下一段的列露進窗內（cw#567
 *  story-long-pages 紅燈：字重複、被切），不要那樣修。 */
export function splitRows(rows: readonly { top: number; bottom: number }[], room: number, goodBreak?: readonly boolean[]): TextPart[] {
  const spans: { start: number; end: number }[] = [];
  let start = 0;
  for (let i = 0; i < rows.length; i++) {
    if (i > start && rows[i].bottom - rows[start].top > room) {
      // 看板 #1025：分段優先停在標點後／詞尾，不切詞中間；往回找最近的好切點。
      let end = i - 1;
      if (goodBreak) while (end > start && !goodBreak[end]) end -= 1;
      spans.push({ start, end });
      start = end + 1;
      i = start - 1;
    }
  }
  if (rows.length) spans.push({ start, end: rows.length - 1 });
  if (!spans.length) return [{ top: 0, height: 0 }];
  const last = spans[spans.length - 1];
  const prev = spans[spans.length - 2];
  // 最後兩段列數差超過一列就逐列挪到接近平均；挪完最後一段超過書頁高度就停。
  while (prev && (prev.end - prev.start) - (last.end - last.start) > 1
    && (!goodBreak || goodBreak[prev.end - 1])
    && rows[last.end].bottom - rows[last.start - 1].top <= room) {
    prev.end -= 1;
    last.start -= 1;
  }
  // 看板 #1019：列上可能帶字數（rowsOf 累計），算每段字數給錄音進度換段用。
  const counted = rows as readonly { top: number; bottom: number; chars?: number }[];
  return spans.map((s) => ({
    top: rows[s.start].top,
    height: rows[s.end].bottom - rows[s.start].top,
    ...(counted.some((r) => r.chars !== undefined)
      ? { chars: counted.slice(s.start, s.end + 1).reduce((n, r) => n + (r.chars ?? 0), 0) } : {}),
  }));
}

/** 故事標題顯示／朗讀文字：拿掉資料裡的注音大括號記號（如「書裡的{˙ㄉㄜ}朋友」→「書裡的朋友」）。
 *  看板 #1003：只清顯示文字，圖編號仍用原標題算，不動。 */
export function cleanStoryTitle(title: string): string {
  return title.replace(/\{[^}]*\}/g, '');
}

/** 一頁超過這麼多字，書放大、字小一級（還是比內文大），剩下的用翻頁。一、二年級的短句不受影響。 */
export const LONG_STORY_CHARS = 24;
/** 手機（360×640）一個畫面放得下插圖和這麼多大字；再多就照畫面高度分段。 */
export const PHONE_STORY_CHARS = 9;
export const storyChars = (text: string): number => (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
export const isLongStory = (text: string): boolean => storyChars(text) > LONG_STORY_CHARS;

const PUNCT = new Set([...'，。！？、；：「」『』（）…—·']);

/** 每個字後面能不能分段：標點後、或詞尾（下一字不是標點）才可以。 */
export function goodBreakAfter(chars: readonly string[], wordEnds: ReadonlySet<number>): boolean[] {
  return chars.map((c, i) => PUNCT.has(c) || (wordEnds.has(i) && !PUNCT.has(chars[i + 1] ?? '')));
}

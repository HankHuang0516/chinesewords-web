/** 故事文字的一段：從哪裡開始（相對文字最上面）、多高。 */
export interface TextPart { top: number; height: number }

/** 把量到的字排成一列一列：上緣差不到半個字高就是同一列。 */
export function rowsOf(boxes: readonly { top: number; bottom: number }[]): { top: number; bottom: number }[] {
  const rows: { top: number; bottom: number }[] = [];
  for (const box of [...boxes].sort((a, b) => a.top - b.top)) {
    const row = rows[rows.length - 1];
    if (row && box.top < (row.top + row.bottom) / 2) row.bottom = Math.max(row.bottom, box.bottom);
    else rows.push({ ...box });
  }
  return rows;
}

/** 書頁放不下整頁文字時，一段放幾列就翻頁，不會切到半列。放得下就只有一段。
 *  看板 #1003：最後一段只剩一列時書本空一大塊，從前一段挪一列過來重新分
 *  （前一段至少留兩列），最後一段至少兩列。 */
export function splitRows(rows: readonly { top: number; bottom: number }[], room: number): TextPart[] {
  const spans: { start: number; end: number }[] = [];
  let start = 0;
  for (let i = 0; i < rows.length; i++) {
    if (i > start && rows[i].bottom - rows[start].top > room) {
      spans.push({ start, end: i - 1 });
      start = i;
    }
  }
  if (rows.length) spans.push({ start, end: rows.length - 1 });
  if (!spans.length) return [{ top: 0, height: 0 }];
  const last = spans[spans.length - 1];
  const prev = spans[spans.length - 2];
  if (prev && last.end - last.start === 0 && prev.end - prev.start >= 2) {
    prev.end -= 1;
    last.start -= 1;
  }
  return spans.map((s) => ({ top: rows[s.start].top, height: rows[s.end].bottom - rows[s.start].top }));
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

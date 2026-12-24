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

/** 書頁放不下整頁文字時，一段放幾列就翻頁，不會切到半列。放得下就只有一段。 */
export function splitRows(rows: readonly { top: number; bottom: number }[], room: number): TextPart[] {
  const parts: TextPart[] = [];
  let start = 0;
  for (let i = 0; i < rows.length; i++) {
    if (i > start && rows[i].bottom - rows[start].top > room) {
      parts.push({ top: rows[start].top, height: rows[i - 1].bottom - rows[start].top });
      start = i;
    }
  }
  if (rows.length) parts.push({ top: rows[start].top, height: rows[rows.length - 1].bottom - rows[start].top });
  return parts.length ? parts : [{ top: 0, height: 0 }];
}

/** 一頁超過這麼多字，書放大、字小一級（還是比內文大），剩下的用翻頁。一、二年級的短句不受影響。 */
export const LONG_STORY_CHARS = 24;
/** 手機（360×640）一個畫面放得下插圖和這麼多大字；再多就照畫面高度分段。 */
export const PHONE_STORY_CHARS = 9;
export const storyChars = (text: string): number => (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
export const isLongStory = (text: string): boolean => storyChars(text) > LONG_STORY_CHARS;

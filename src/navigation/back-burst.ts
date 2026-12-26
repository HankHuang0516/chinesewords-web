/**
 * 孩子常會連按兩下返回。從課內頁回到地圖後，0.3 秒內再來的返回算同一次連按，
 * 留在地圖；隔 0.3 秒以上才算真的要再退一層。
 * 時間從「第一下」算起，被擋掉的那幾下不會延長，所以最多只擋 0.3 秒。
 */
export const BACK_BURST_MS = 300;
const SAME_SPOT_PX = 16;

/** 瀏覽器、手機返回鍵和左緣滑沒有按的位置。 */
export type BackPress = { hash: string; at: number; point?: { x: number; y: number } };

export const isLessonMap = (hash: string) => /^#\/lesson\/[a-z0-9]+(?:-[a-z0-9]+)+$/.test(hash);

export function isBackBurst(first: BackPress | null, next: BackPress): boolean {
  if (!first || !isLessonMap(next.hash) || !first.hash.startsWith(next.hash + '/')) return false;
  if (next.at - first.at >= BACK_BURST_MS) return false;
  if (!first.point || !next.point) return true;
  return Math.hypot(next.point.x - first.point.x, next.point.y - first.point.y) <= SAME_SPOT_PX;
}

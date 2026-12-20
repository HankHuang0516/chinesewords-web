// 看板 #571：筆順判定收窄。cw#349 全域 leniency 2.5 修好堂第 8 筆誤拒，
// 但負控制實測（hanzi-writer 3.7.0 strokeMatches 移植量測）：堂全筆反向/錯位/
// 錯序/旋轉/縮小 55 案，2.5 接受 21 案、1.2 只接受 1 案（極短筆縮小，舊行為）。
// 誤拒根因只在「短筆＋後面有平行筆」：描跡偏向平行後筆時 better-match 觸發
// leniency 下修（×0.3~0.6），avgDist 門檻 350×0.5×1.2=210 再被下修而誤拒。
// 修法：leniency 全程維持 1.2（方向/形狀/長度/起訖門檻不放寬），只有短筆＋
// 平行後筆情境把 averageDistanceThreshold 350→550（只放寬平均距離一項）。
// 堂第 8 筆（長 226）是堂唯一符合的筆；偏移 dy=-110 由 REJECT 變 ACCEPT，
// 負控制回到 1/55，與 1.2 基準相同。

export const BASE_LENIENCY = 1.2;
export const BASE_AVG_DIST_THRESHOLD = 350;
export const RELAXED_AVG_DIST_THRESHOLD = 550;

// 短筆：median 總長（1024 座標系）不超過 240（堂第 8 筆長 226）。
const SHORT_STROKE_MAX_LENGTH = 240;
// 平行後筆：整筆方向 cosine ≥ 0.9、後筆比本筆長、兩筆中心距離 100~200
// （太遠不會誤判 better-match；太近的平行筆本來就難以區分，不放寬）。
// 翰林 3 年級 414 字盤點：符合 313/4903 筆（6.38%，24 課 medians 全數），堂只有第 8 筆符合。
const PARALLEL_COSINE_MIN = 0.9;
const PARALLEL_CENTROID_MIN_DIST = 100;
const PARALLEL_CENTROID_MAX_DIST = 200;

type Pt = { x: number; y: number };

const toPts = (median: number[][]): Pt[] => median.map(([x, y]) => ({ x, y }));

const strokeLength = (pts: Pt[]): number =>
  pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);

const direction = (pts: Pt[]): Pt => ({
  x: pts[pts.length - 1].x - pts[0].x,
  y: pts[pts.length - 1].y - pts[0].y,
});

const centroid = (pts: Pt[]): Pt => ({
  x: pts.reduce((sum, p) => sum + p.x, 0) / pts.length,
  y: pts.reduce((sum, p) => sum + p.y, 0) / pts.length,
});

/** 該筆是否為「短筆且後面有平行筆」——唯一需要放寬 avgDist 的情境。 */
export function isShortStrokeWithParallelLater(medians: number[][][], strokeNum: number): boolean {
  const median = medians[strokeNum];
  if (!median || median.length < 2) return false;
  const pts = toPts(median);
  if (strokeLength(pts) > SHORT_STROKE_MAX_LENGTH) return false;
  const dir = direction(pts);
  const dirLen = Math.hypot(dir.x, dir.y);
  if (dirLen === 0) return false;
  const center = centroid(pts);
  for (let k = strokeNum + 1; k < medians.length; k++) {
    const later = toPts(medians[k]);
    if (later.length < 2) continue;
    const laterDir = direction(later);
    const laterDirLen = Math.hypot(laterDir.x, laterDir.y);
    if (laterDirLen === 0) continue;
    const cosine = (dir.x * laterDir.x + dir.y * laterDir.y) / dirLen / laterDirLen;
    if (cosine < PARALLEL_COSINE_MIN) continue;
    if (strokeLength(later) <= strokeLength(pts)) continue;
    const laterCenter = centroid(later);
    const centerDist = Math.hypot(center.x - laterCenter.x, center.y - laterCenter.y);
    if (centerDist >= PARALLEL_CENTROID_MIN_DIST && centerDist <= PARALLEL_CENTROID_MAX_DIST) {
      return true;
    }
  }
  return false;
}

/** 每一筆的 quiz 判定參數：leniency 恆 1.2，只有短筆＋平行後筆放寬 avgDist 門檻。 */
export function quizParamsForStroke(
  medians: number[][][],
  strokeNum: number,
): { leniency: number; averageDistanceThreshold: number } {
  return {
    leniency: BASE_LENIENCY,
    averageDistanceThreshold: isShortStrokeWithParallelLater(medians, strokeNum)
      ? RELAXED_AVG_DIST_THRESHOLD
      : BASE_AVG_DIST_THRESHOLD,
  };
}

// 白紙默寫相似度（看板 #100）。
//
// 公平原則：默寫考的是「記不記得字形」，不是筆順（筆順已在寫字關練過），
// 所以不看順序、不看起筆方向；位置與大小只輕扣（小朋友常寫偏、寫小），
// 缺筆、多筆、亂畫才重扣。白卷 0 分。
//
// 算法：原字 medians 與小朋友筆跡都重採樣成等距點雲，
//   覆蓋率 coverage = 原字每個點離筆跡多近（軟性給分，容錯半徑約框寬 9%）
//   精準率 precision = 筆跡每個點離原字多近（亂畫、多筆會拉低）
// 覆蓋率一半按點數、一半按筆畫平均，短筆畫（點）缺了也算一筆。
// 位置/大小：先把筆跡往原字中心與大小對齊（有上限），再依偏移量輕扣，
// 最多扣 20 分，形狀對了不會因為寫偏就被判重現。
// 筆畫數差太多再乘一個輕係數（連筆、拆筆只小扣）。

export interface Pt {
  x: number;
  y: number;
}

export interface DictationScore {
  /** 0-100 整數 */
  score: number;
  coverage: number;
  precision: number;
  /** 每筆原字的覆蓋率 0-1，閃紅用 */
  strokeCoverage: number[];
  /** 覆蓋率太低（缺/錯）的原字筆畫 index */
  weakStrokes: number[];
  userStrokeCount: number;
  refStrokeCount: number;
}

/** HanziWriter medians 座標（1024 格、y 向上、bounds y -124..900）轉框內 0..1（y 向下）。 */
export function medianToBoard(p: number[]): Pt {
  return { x: p[0] / 1024, y: (900 - p[1]) / 1024 };
}

const SPACING = 0.018;

function resample(points: Pt[]): Pt[] {
  if (points.length === 0) return [];
  if (points.length === 1) return [points[0]];
  const out: Pt[] = [points[0]];
  let carry = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    let d = SPACING - carry;
    while (d < len) {
      const t = d / len;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      d += SPACING;
    }
    carry = (carry + len) % SPACING;
  }
  const last = points[points.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > SPACING * 0.4) out.push(last);
  // 點筆畫（很短）至少留 2 個點，覆蓋率才不會被單點代表
  if (out.length === 1) out.push(last);
  return out;
}

function strokeLength(points: Pt[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i += 1) {
    len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return len;
}

/** 軟性給分：距離 0 給 1，約框寬 9% 給 e^-1，越遠越接近 0。 */
function credit(dist: number): number {
  const t = dist / 0.09;
  return Math.exp(-t * t);
}

function nearestCredit(p: Pt, cloud: Pt[]): number {
  let best = Infinity;
  for (const q of cloud) {
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d < best) best = d;
    if (best === 0) break;
  }
  return credit(best);
}

interface Box {
  cx: number;
  cy: number;
  size: number;
}

function cloudBox(cloud: Pt[]): Box {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of cloud) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    size: Math.max(maxX - minX, maxY - minY, 0.001),
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * @param medians 原字 hanziWriter.medians
 * @param userStrokes 小朋友筆跡，每筆是框內 0..1 座標的點列（y 向下）
 */
export function scoreDictation(medians: number[][][], userStrokes: Pt[][]): DictationScore {
  const refStrokes = medians.map((s) => resample(s.map(medianToBoard)));
  const refCloud = refStrokes.flat();
  // 幾乎沒動的點（誤觸）不算一筆；點筆畫的短線保留
  const drawn = userStrokes.filter((s) => s.length > 0 && (s.length > 1 || strokeLength(s) > 0));
  const meaningful = drawn.filter((s) => strokeLength(s) >= 0.012 || s.length >= 2);
  const userCloudRaw = meaningful.flatMap((s) => resample(s));

  const empty: DictationScore = {
    score: 0,
    coverage: 0,
    precision: 0,
    strokeCoverage: refStrokes.map(() => 0),
    weakStrokes: refStrokes.map((_, i) => i),
    userStrokeCount: meaningful.length,
    refStrokeCount: refStrokes.length,
  };
  if (userCloudRaw.length === 0 || refCloud.length === 0) return empty;

  // 位置/大小對齊（有上限）＋輕扣。少筆/多筆會拉歪外框，
  // 所以同時試「原位置」「只移中心」「移中心＋縮放」三種對齊，取分數最高者，
  // 避免寫對的筆畫被對齊拖垮。
  const refBox = cloudBox(refCloud);
  const userBox = cloudBox(userCloudRaw);
  const wantScale = refBox.size / userBox.size;
  const scale = clamp(wantScale, 0.55, 1.8);
  const shiftX = clamp(refBox.cx - userBox.cx, -0.3, 0.3);
  const shiftY = clamp(refBox.cy - userBox.cy, -0.3, 0.3);
  const shiftDist = Math.hypot(refBox.cx - userBox.cx, refBox.cy - userBox.cy);
  const candidates: { cloud: Pt[]; penalty: number }[] = [
    { cloud: userCloudRaw, penalty: 0 },
    {
      cloud: userCloudRaw.map((p) => ({ x: p.x + shiftX, y: p.y + shiftY })),
      penalty: Math.min(20, shiftDist * 55),
    },
    {
      cloud: userCloudRaw.map((p) => ({
        x: userBox.cx + (p.x - userBox.cx) * scale + shiftX,
        y: userBox.cy + (p.y - userBox.cy) * scale + shiftY,
      })),
      penalty: Math.min(20, shiftDist * 55 + Math.abs(Math.log(wantScale)) * 10),
    },
  ];

  const countRatio =
    Math.abs(meaningful.length - refStrokes.length) /
    Math.max(meaningful.length, refStrokes.length, 1);
  const countFactor = 1 - Math.min(0.18, countRatio * 0.35);

  let best: {
    raw: number;
    coverage: number;
    precision: number;
    strokeCoverage: number[];
  } | null = null;
  for (const { cloud, penalty } of candidates) {
    const strokeCoverage = refStrokes.map((pts) =>
      pts.length === 0 ? 0 : pts.reduce((sum, p) => sum + nearestCredit(p, cloud), 0) / pts.length,
    );
    const pointCoverage =
      refCloud.reduce((sum, p) => sum + nearestCredit(p, cloud), 0) / refCloud.length;
    const strokeMean =
      strokeCoverage.length === 0
        ? 0
        : strokeCoverage.reduce((a, b) => a + b, 0) / strokeCoverage.length;
    const coverage = 0.5 * pointCoverage + 0.5 * strokeMean;
    const precision =
      cloud.reduce((sum, p) => sum + nearestCredit(p, refCloud), 0) / cloud.length;
    const raw =
      100 * Math.pow(coverage, 0.9) * Math.pow(precision, 0.75) * countFactor - penalty;
    if (!best || raw > best.raw) best = { raw, coverage, precision, strokeCoverage };
  }
  const { coverage, precision, strokeCoverage } = best!;
  const score = Math.round(clamp(best!.raw, 0, 100));

  return {
    score,
    coverage,
    precision,
    strokeCoverage,
    weakStrokes: strokeCoverage
      .map((c, i) => (c < 0.5 ? i : -1))
      .filter((i) => i >= 0),
    userStrokeCount: meaningful.length,
    refStrokeCount: refStrokes.length,
  };
}

export type DictationBand = 'great' | 'ok' | 'again';

export function dictationBand(score: number, passScore = 60): DictationBand {
  if (score >= 80) return 'great';
  if (score >= passScore) return 'ok';
  return 'again';
}

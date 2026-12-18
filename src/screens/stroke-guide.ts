import type { CharData } from '../data/types';

/**
 * 看板 #183：寫錯時的紅色筆順引導。
 * 路徑直接照既有 hanziWriter medians（教學筆順資料）走，
 * 起筆到收筆依序連線，不新增任何幾何形狀組件或裝飾動畫（Hank #133）。
 */

/** medians 原始座標（1024 方格、y 向上）依序連成的路徑，方向即筆順方向。 */
export function medianGuidePath(median: number[][]): string {
  return median.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
}

export function medianGuideLength(median: number[][]): number {
  let total = 0;
  for (let i = 1; i < median.length; i++) {
    total += Math.hypot(median[i][0] - median[i - 1][0], median[i][1] - median[i - 1][1]);
  }
  return total;
}

/** 引導播放時間：短筆不拖、長筆看得清方向；播完另停留一小段再消失。 */
export function guideDurationMs(median: number[][]): number {
  return Math.round(Math.min(1800, Math.max(650, medianGuideLength(median) * 1.6)));
}

export const GUIDE_HOLD_MS = 700;

export interface GuideCoverage {
  chars: number;
  strokes: number;
  missing: string[];
}

/**
 * 逐字逐筆檢查每個可寫筆劃都有紅色引導所需的路徑／方向資料：
 * strokes 與 medians 筆數一致、每筆 median 至少 2 點且座標有限、
 * 路徑長度 > 0（有方向）、筆劃 outline 非空。缺一筆就列進 missing。
 */
export function checkGuideCoverage(chars: Pick<CharData, 'char' | 'hanziWriter'>[]): GuideCoverage {
  const missing: string[] = [];
  let strokes = 0;
  for (const c of chars) {
    const { strokes: outlines, medians } = c.hanziWriter;
    if (outlines.length !== medians.length) {
      missing.push(`${c.char}: strokes ${outlines.length} != medians ${medians.length}`);
    }
    const count = Math.max(outlines.length, medians.length);
    for (let i = 0; i < count; i++) {
      strokes += 1;
      const median = medians[i];
      if (!median || median.length < 2) {
        missing.push(`${c.char} 第 ${i + 1} 筆: median 缺失或少於 2 點`);
        continue;
      }
      if (!median.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))) {
        missing.push(`${c.char} 第 ${i + 1} 筆: median 座標非有限值`);
        continue;
      }
      if (medianGuideLength(median) <= 0) {
        missing.push(`${c.char} 第 ${i + 1} 筆: median 路徑長度為 0，無方向`);
      }
      if (!outlines[i]?.trim()) {
        missing.push(`${c.char} 第 ${i + 1} 筆: stroke outline 缺失`);
      }
    }
  }
  return { chars: chars.length, strokes, missing };
}

export function assertGuideCoverage(chars: Pick<CharData, 'char' | 'hanziWriter'>[]): GuideCoverage {
  const coverage = checkGuideCoverage(chars);
  if (coverage.missing.length > 0) {
    throw new Error(`紅色筆順引導資料缺漏 ${coverage.missing.length} 筆：${coverage.missing.join('；')}`);
  }
  return coverage;
}

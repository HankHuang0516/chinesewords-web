import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readyLessons, type Lesson, type LessonIndex } from '../src/data/types';
import {
  assertGuideCoverage,
  checkGuideCoverage,
  guideDurationMs,
  medianGuideLength,
  medianGuidePath,
} from '../src/screens/stroke-guide';

/* 看板 #183（Hank #140）：「換你寫寫看」寫錯改紅色筆順引導，適用所有字所有筆劃。
   - 逐字逐筆全數檢查 ready 課程每個可寫筆劃都有引導路徑／方向資料，缺一筆失敗
   - 缺資料反例必須被抓出（assert 丟錯）
   - 引導路徑照 medians 起筆到收筆順序，不閃爍、不整筆同時變色 */

const index = JSON.parse(readFileSync('public/content/index.json', 'utf-8')) as LessonIndex;
const ready = readyLessons(index);
const lessons = ready.map(
  (l) => JSON.parse(readFileSync(`public/${l.file}`, 'utf-8')) as Lesson,
);
const allChars = lessons.flatMap((l) => l.chars);

describe('board183 紅色筆順引導全數覆蓋', () => {
  it('所有 ready 課、所有字、每一筆都有引導資料（2031 字 / 21924 筆，含翰林一年級 300 字＋南一三年級 357 字＋南一四年級 350 字＋翰林五年級 440 字）', () => {
    const coverage = assertGuideCoverage(allChars);
    expect(coverage.missing).toEqual([]);
    expect(coverage.chars).toBe(2031);
    expect(coverage.strokes).toBe(21924);
  it('所有 ready 課、所有字、每一筆都有引導資料（2073 字 / 21857 筆，含翰林一年級 300 字＋翰林二年級 482 字＋南一三年級 357 字＋南一四年級 350 字）', () => {
    const coverage = assertGuideCoverage(allChars);
    expect(coverage.missing).toEqual([]);
    expect(coverage.chars).toBe(2073);
    expect(coverage.strokes).toBe(21857);
  });

  it('缺資料反例必須失敗：median 缺失／單點／零長度／筆數不一致', () => {
    const base = allChars[0];
    const clone = () => JSON.parse(JSON.stringify(base)) as typeof base;

    const noMedian = clone();
    noMedian.hanziWriter.medians[0] = [];
    expect(checkGuideCoverage([noMedian]).missing.length).toBeGreaterThan(0);
    expect(() => assertGuideCoverage([noMedian])).toThrow(/缺漏/);

    const singlePoint = clone();
    singlePoint.hanziWriter.medians[0] = [[100, 100]];
    expect(() => assertGuideCoverage([singlePoint])).toThrow(/缺漏/);

    const zeroLength = clone();
    zeroLength.hanziWriter.medians[0] = [[100, 100], [100, 100]];
    expect(() => assertGuideCoverage([zeroLength])).toThrow(/缺漏/);

    const countMismatch = clone();
    countMismatch.hanziWriter.medians.pop();
    expect(() => assertGuideCoverage([countMismatch])).toThrow(/缺漏/);

    const noOutline = clone();
    noOutline.hanziWriter.strokes[0] = '';
    expect(() => assertGuideCoverage([noOutline])).toThrow(/缺漏/);
  });

  it('引導路徑照 medians 起筆到收筆順序連線', () => {
    for (const c of allChars) {
      for (const median of c.hanziWriter.medians) {
        const d = medianGuidePath(median);
        const [sx, sy] = median[0];
        const [ex, ey] = median[median.length - 1];
        expect(d.startsWith(`M ${sx} ${sy}`), c.char).toBe(true);
        expect(d.endsWith(`L ${ex} ${ey}`), c.char).toBe(true);
        expect(medianGuideLength(median), c.char).toBeGreaterThan(0);
      }
    }
  });

  it('播放時間有上下限，長筆不短於短筆', () => {
    expect(guideDurationMs([[0, 0], [10, 0]])).toBe(650);
    expect(guideDurationMs([[0, 0], [2000, 0]])).toBe(1800);
    expect(guideDurationMs([[0, 0], [500, 0]])).toBeGreaterThan(
      guideDurationMs([[0, 0], [100, 0]]),
    );
  });

  it('寫錯 overlay 是紅色方向描繪，不是閃爍或整筆填色', () => {
    const flow = readFileSync('src/screens/CharFlow.tsx', 'utf8');
    const css = readFileSync('src/styles.css', 'utf8');
    // 每次 onMistake 都以新 revision 重播引導（連續寫錯每次都播）
    expect(flow).toContain('setMistake({ stroke: strokeData.strokeNum, revision: ++mistakeRevision.current })');
    expect(flow).toContain('medianGuidePath(data.hanziWriter.medians[mistake.stroke])');
    expect(flow).toContain('data-guide="red-median"');
    expect(flow).not.toContain('stroke-hint-frame');
    expect(css).toContain('.stroke-guide-path');
    expect(css).toContain('stroke: #d62828');
    expect(css).toContain('@keyframes stroke-guide-draw');
    expect(css).not.toContain('stroke-mistake-pulse');
    expect(css).not.toContain('.stroke-mistake-hint path { fill:');
    // overlay 不擋筆：播放中提早下筆照常判定
    expect(css).toMatch(/\.stroke-mistake-hint \{[^}]*pointer-events: none/);
  });
});

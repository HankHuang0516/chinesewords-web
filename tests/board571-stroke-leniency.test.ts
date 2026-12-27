// 看板 #571：leniency 2.5 收窄——只有短筆＋平行後筆放寬 avgDist，其餘維持 1.2/350。
// 修前重現（hanzi-writer 3.7.0 strokeMatches 移植量測，堂 11 筆）：
//   第 8 筆正確描法偏移 dy=-110：1.2 REJECT（誤拒）、2.5 ACCEPT。
//   負控制 55 案（反向/錯位300/錯序/旋轉90/縮小15%）：2.5 接受 21、1.2 接受 1。
// 修後同法：dy=-110 ACCEPT、負控制 1/55（與 1.2 基準相同）。
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  isShortStrokeWithParallelLater,
  quizParamsForStroke,
} from '../src/screens/stroke-leniency';

// 堂 medians（hanlin-g3-a-l04，cw#348 後版本）
const TANG_MEDIANS = [
  [[468, 833], [511, 795], [506, 624], [502, 603], [489, 590]],
  [[320, 718], [374, 666], [387, 638]],
  [[686, 791], [706, 756], [599, 655]],
  [[197, 578], [211, 544], [205, 515], [169, 434], [168, 380]],
  [[240, 517], [255, 530], [419, 559], [726, 601], [782, 600], [818, 580], [829, 560], [767, 481], [756, 477]],
  [[331, 450], [353, 435], [367, 413], [400, 287]],
  [[382, 453], [391, 444], [408, 443], [564, 476], [613, 477], [635, 458], [641, 443], [616, 378], [593, 371]],
  [[419, 300], [432, 314], [567, 336], [637, 328]],
  [[336, 171], [409, 161], [610, 194], [660, 189]],
  [[462, 299], [497, 265], [494, 75], [477, 53]],
  [[179, 10], [233, -2], [436, 24], [749, 47], [785, 42], [837, 24]],
];

describe('board571 stroke leniency', () => {
  it('堂只有第 8 筆（index 7）符合短筆＋平行後筆', () => {
    const qualifying = TANG_MEDIANS.map((_, i) => i).filter((i) =>
      isShortStrokeWithParallelLater(TANG_MEDIANS, i),
    );
    expect(qualifying).toEqual([7]);
  });

  it('leniency 全程 1.2，只有符合的筆 avgDist 門檻 550、其餘 350', () => {
    TANG_MEDIANS.forEach((_, i) => {
      const params = quizParamsForStroke(TANG_MEDIANS, i);
      expect(params.leniency).toBe(1.2);
      expect(params.averageDistanceThreshold).toBe(i === 7 ? 550 : 350);
    });
  });

  it('故意改錯必失敗：長筆或無平行後筆不得放寬', () => {
    // 長橫筆（長 >240）即使後面有平行筆也不放寬
    const longStroke = [
      [[100, 500], [700, 500]],
      [[100, 350], [800, 350]],
    ];
    expect(isShortStrokeWithParallelLater(longStroke, 0)).toBe(false);
    // 短筆但後筆不平行（垂直）不放寬
    const notParallel = [
      [[400, 500], [600, 500]],
      [[500, 400], [500, 100]],
    ];
    expect(isShortStrokeWithParallelLater(notParallel, 0)).toBe(false);
    // 短筆＋平行後筆但距離太近（<100）不放寬
    const tooClose = [
      [[400, 500], [600, 500]],
      [[350, 450], [700, 450]],
    ];
    expect(isShortStrokeWithParallelLater(tooClose, 0)).toBe(false);
    // 符合情境（短筆、平行後筆較長、中心距 100~200）才放寬
    const qualifying = [
      [[400, 500], [600, 500]],
      [[300, 360], [700, 360]],
    ];
    expect(isShortStrokeWithParallelLater(qualifying, 0)).toBe(true);
  });

  it('翰林 3 年級 414 字盤點：符合放寬的筆數有界（不全域放寬）', () => {
    let chars = 0;
    let strokes = 0;
    let qualifying = 0;
    for (const sem of ['a', 'b']) {
      for (let lesson = 1; lesson <= 12; lesson++) {
        const id = `hanlin-g3-${sem}-l${String(lesson).padStart(2, '0')}`;
        const data = JSON.parse(readFileSync(`public/content/${id}.json`, 'utf-8'));
        for (const c of data.chars) {
          chars += 1;
          const medians = (c.hanziWriter?.medians ?? []) as number[][][];
          strokes += medians.length;
          medians.forEach((_, i) => {
            if (isShortStrokeWithParallelLater(medians, i)) qualifying += 1;
          });
        }
      }
    }
    expect(chars).toBe(414);
    expect(strokes).toBe(4903);
    // 實測 418/4903（8.53%，2026-12-27 最後 85 字換來源後重數；換 155 字後 412；同一天中線走到筆畫頭尾後 406，「日、目、貝」裡的橫超過 240 就不算短筆；再之前字形照標準修過後 416，12-26 換來源後 396，再之前 313，24 課課檔 medians 全數；先前 312/4890 為嗝補筆順前計數，嗝 13 筆含 1 符合筆）；上限 10% 擋住日後誤改成全域放寬
    expect(qualifying).toBe(418);
    expect(qualifying / strokes).toBeLessThan(0.1);
  });

  it('多音字 otherReadings（muse-2 清單 10 課字） 逐字對帳（未解釋 0）', () => {
    const expected: Record<string, [string, string[]][]> = {
      'hanlin-g3-a-l04:冒': [['ㄇㄛˋ', ['冒頓']]],
      'hanlin-g3-a-l05:結': [['ㄐㄧㄝ', ['結實']]],
      'hanlin-g3-a-l08:應': [['ㄧㄥˋ', ['應付', '答應']]],
      'hanlin-g3-a-l10:參': [['ㄕㄣ', ['參星', '高麗人參']], ['ㄘㄣ', ['參差不齊']], ['ㄙㄢ', ['參拾']]],
      'hanlin-g3-a-l11:查': [['ㄓㄚ', ['山查']]],
      'hanlin-g3-b-l03:骨': [['ㄍㄨˊ', ['骨頭']], ['ㄍㄨ', ['花骨朵']]],
      'hanlin-g3-b-l05:參': [['ㄕㄣ', ['參星', '高麗人參']], ['ㄘㄣ', ['參差不齊']], ['ㄙㄢ', ['參拾']]],
      'hanlin-g3-b-l05:乾': [['ㄑㄧㄢˊ', ['乾隆']]],
      'hanlin-g3-b-l10:無': [['ㄇㄛˊ', ['南無']]],
      'hanlin-g3-b-l11:佛': [['ㄈㄨˊ', ['仿佛']]],
    };
    // muse-2 清單逐列：冒/結/應/參(A10)/查/骨/參(B5)/乾/無/佛 共 10 個課字。
    for (const [key, readings] of Object.entries(expected)) {
      const [lessonId, char] = key.split(':');
      const data = JSON.parse(readFileSync(`public/content/${lessonId}.json`, 'utf-8'));
      const entry = data.chars.find((c: { char: string }) => c.char === char);
      expect(entry, key).toBeTruthy();
      expect(entry.otherReadings, key).toEqual(readings);
    }
  });
});

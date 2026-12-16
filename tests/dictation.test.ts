import { describe, expect, it } from 'vitest';
import {
  dictationBand,
  medianToBoard,
  scoreDictation,
  type Pt,
} from '../src/dictation/similarity';
import {
  dictationPending,
  emptyProgress,
  migrate,
  recordDictation,
} from '../src/progress/progress';

// 真實 medians（k1-00 三、五），校準表同款合成筆跡
const SAN = [
  [[280, 620], [500, 644], [724, 680]],
  [[320, 364], [668, 420]],
  [[120, 92], [412, 128], [680, 148], [916, 172]],
];
const WU = [
  [[216, 636], [452, 668], [752, 704]],
  [[480, 636], [416, 380], [340, 140]],
  [[264, 380], [448, 408], [648, 440], [688, 404], [600, 164]],
  [[104, 88], [328, 108], [648, 132], [916, 148]],
];

const asUser = (medians: number[][][], fn: (pts: Pt[]) => Pt[] = (s) => s) =>
  medians.map((s) => fn(s.map(medianToBoard)));

function scribble(): Pt[][] {
  const strokes: Pt[][] = [];
  for (let i = 0; i < 6; i += 1) {
    const pts: Pt[] = [];
    for (let t = 0; t <= 20; t += 1) {
      pts.push({ x: 0.1 + 0.8 * (t / 20), y: 0.15 + i * 0.14 + Math.sin(t * 1.7 + i) * 0.05 });
    }
    strokes.push(pts);
  }
  return strokes;
}

describe('白紙默寫相似度校準', () => {
  it('正確默寫 >=80 噴彩帶', () => {
    expect(scoreDictation(SAN, asUser(SAN)).score).toBeGreaterThanOrEqual(95);
    expect(scoreDictation(WU, asUser(WU)).score).toBeGreaterThanOrEqual(95);
  });

  it('白卷 0 分、全部筆畫弱', () => {
    const r = scoreDictation(SAN, []);
    expect(r.score).toBe(0);
    expect(r.weakStrokes).toEqual([0, 1, 2]);
  });

  it('少一筆：三寫成二 <60 重現，五少最後一筆 60-79 鼓勵', () => {
    const san = scoreDictation(SAN, asUser(SAN).slice(0, -1));
    expect(san.score).toBeLessThan(60);
    expect(san.weakStrokes).toContain(2);
    const wu = scoreDictation(WU, asUser(WU).slice(0, -1));
    expect(wu.score).toBeGreaterThanOrEqual(60);
    expect(wu.score).toBeLessThan(80);
    expect(wu.weakStrokes).toContain(3);
  });

  it('多一筆扣分但不歸零', () => {
    const r = scoreDictation(WU, [...asUser(WU), [{ x: 0.15, y: 0.9 }, { x: 0.85, y: 0.9 }]]);
    expect(r.score).toBeGreaterThanOrEqual(60);
    expect(r.score).toBeLessThan(85);
  });

  it('位置偏移與寫小一半仍 >=80（形狀對不因寫偏重現）', () => {
    const shifted = asUser(SAN, (pts) => pts.map((p) => ({ x: p.x + 0.15, y: p.y + 0.12 })));
    expect(scoreDictation(SAN, shifted).score).toBeGreaterThanOrEqual(80);
    const small = asUser(WU, (pts) =>
      pts.map((p) => ({ x: 0.5 + (p.x - 0.5) * 0.5, y: 0.5 + (p.y - 0.5) * 0.5 })),
    );
    expect(scoreDictation(WU, small).score).toBeGreaterThanOrEqual(80);
  });

  it('亂畫塗滿 <60', () => {
    expect(scoreDictation(SAN, scribble()).score).toBeLessThan(60);
    expect(scoreDictation(WU, scribble()).score).toBeLessThan(60);
  });

  it('只寫一半筆畫 <60', () => {
    expect(scoreDictation(WU, asUser(WU).slice(0, 2)).score).toBeLessThan(60);
  });

  it('筆順顛倒不扣分', () => {
    expect(scoreDictation(WU, [...asUser(WU)].reverse()).score).toBeGreaterThanOrEqual(95);
  });

  it('分段門檻 80/60', () => {
    expect(dictationBand(80)).toBe('great');
    expect(dictationBand(79)).toBe('ok');
    expect(dictationBand(60)).toBe('ok');
    expect(dictationBand(59)).toBe('again');
    expect(dictationBand(0)).toBe('again');
  });
});

describe('默寫重現佇列存檔', () => {
  it('舊存檔沒有 dictation 欄位也相容', () => {
    const p = migrate({ version: 1, chars: {}, quizStars: {}, storyRead: {}, totalSeconds: 5 });
    expect(p.dictation).toEqual({});
    expect(p.totalSeconds).toBe(5);
  });

  it('壞掉的 dictation 資料被清掉不炸', () => {
    const p = migrate({ version: 1, dictation: { 'k1-00': { 三: { pending: 'yes' }, 五: null }, x: 3 } });
    expect(p.dictation['k1-00']['三'].pending).toBe(false);
    expect(p.dictation['k1-00']['五']).toBeUndefined();
  });

  it('同字不重複排、次數累計、pending 可清除', () => {
    let p = emptyProgress();
    p = recordDictation(p, 'k1-00', '三', 30, true);
    p = recordDictation(p, 'k1-00', '三', 45, true);
    expect(Object.keys(p.dictation['k1-00'])).toEqual(['三']);
    expect(p.dictation['k1-00']['三'].attempts).toBe(2);
    expect(dictationPending(p, 'k1-00', '三')).toBe(true);
    p = recordDictation(p, 'k1-00', '三', 88, false);
    expect(dictationPending(p, 'k1-00', '三')).toBe(false);
    expect(p.dictation['k1-00']['三'].lastScore).toBe(88);
  });

  it('不影響 learned 與星星欄位', () => {
    const p = recordDictation(emptyProgress(), 'k1-00', '三', 0, true);
    expect(p.chars).toEqual({});
    expect(p.quizStars).toEqual({});
  });
});

// 補間隔（2026-12-27）：該碰到的筆畫補到剛好碰到。守五件事：
// 一、本來相連的不可以被拆開、補好的不可以退回去（取樣）；二、寫字判定：照寫沒有多擋，寫錯沒有多放過（取樣）；
// 三、調過的每一筆，中線起點和終點都在外形裡；四、中線兩端要走到筆畫的頭尾、走在筆畫中間；五、短橫不可以為了去碰旁邊而被拉斜（取樣）。
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import type { Lesson } from '../src/data/types';
import { quizParamsForStroke } from '../src/screens/stroke-leniency';

type Point = [number, number];
type XY = { x: number; y: number };
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const sample = json('tests/fixtures/stroke-gaps.json') as { joined: Record<string, [string, string]>; before: Record<string, Point[][]>; slope: Record<string, Record<string, number>> };
const wanted = new Set([...Object.keys(sample.joined), ...Object.keys(sample.before), ...Object.keys(sample.slope)]);
const cards = readdirSync('public/content').filter((f) => /\d\d\.json$/.test(f)).flatMap((f) => (json(`public/content/${f}`) as Lesson).chars
  .filter((c) => wanted.has(c.char)).map((c) => ({ id: f.slice(0, -5), char: c.char, strokes: c.hanziWriter.strokes, medians: c.hanziWriter.medians as Point[][] })));
const byChar = new Map(cards.map((c) => [c.char, c]));   // 同一個字每一課都一樣（下面有檢查），取一張就好

/** 外框路徑（M、L、Q、C、Z）每段切 6 份，變成多邊形。 */
function polygon(path: string): Point[] {
  const out: Point[] = [];
  let at: Point = [0, 0];
  for (const [, cmd, rest] of path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (rest.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    const step = { M: 2, L: 2, Q: 4, C: 6, Z: 99 }[cmd]!;
    for (let i = 0; i + step <= n.length; i += step) {
      const p: Point[] = [at, ...Array.from({ length: step / 2 }, (_, k): Point => [n[i + k * 2], n[i + k * 2 + 1]])];
      for (let t = cmd === 'M' ? 6 : 1; t <= 6; t++) {
        let q = p;
        while (q.length > 1) q = q.slice(1).map((b, k): Point => [q[k][0] + ((b[0] - q[k][0]) * t) / 6, q[k][1] + ((b[1] - q[k][1]) * t) / 6]);
        out.push(q[0]);
      }
      at = p[p.length - 1];
    }
  }
  return out;
}
const inside = (poly: Point[], [x, y]: Point) => poly.reduce((r, a, i) => {
  const b = poly[(i + 1) % poly.length];
  return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !r : r;
}, false);
const toSegment = ([x, y]: Point, a: Point, b: Point) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
};
/** 兩筆的外框隔多遠；疊到就是 0。 */
const gap = (a: Point[], b: Point[]) => (a.some((p) => inside(b, p)) || b.some((p) => inside(a, p)) ? 0
  : Math.min(...[[a, b], [b, a]].flatMap(([from, to]) => from.map((p) => Math.min(...to.map((q, i) => toSegment(p, q, to[(i + 1) % to.length])))))));
const apart = (strokes: string[], pairs: string) => {
  const poly = strokes.map(polygon);
  return pairs.split(' ').filter(Boolean).filter((p) => { const [i, j] = p.split('-').map(Number); return gap(poly[i - 1], poly[j - 1]) > 4; });   // 4／1024，畫面上看不到
};

/** 沿著中線走 s 這麼遠的位置和方向。 */
const along = (m: Point[], s: number): [Point, Point] => {
  for (let i = 1; ; i++) {
    const [a, b] = [m[i - 1], m[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (s <= l || i === m.length - 1) { const t = Math.min(1, s / l); return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [(b[0] - a[0]) / l, (b[1] - a[1]) / l]]; }
    s -= l;
  }
};
const length = (m: Point[]) => m.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - m[i][0], q[1] - m[i][1]), 0);
/** 中線起點離外形那一頭還差多遠（沿筆畫方向；只算最靠近起點的那一段外框）。 */
const short = (poly: Point[], m: Point[]) => {
  const [from] = along(m, Math.min(length(m) * 0.4, 45));
  const l = Math.hypot(m[0][0] - from[0], m[0][1] - from[1]) || 1;
  const u = [(m[0][0] - from[0]) / l, (m[0][1] - from[1]) / l];
  return poly.reduce((best, p) => {
    const ahead = (p[0] - m[0][0]) * u[0] + (p[1] - m[0][1]) * u[1];
    const near = Math.hypot(p[0] - m[0][0], p[1] - m[0][1]);
    return ahead > best && m.slice(1).every((q, i) => toSegment(p, m[i], q) > near - 0.5) ? ahead : best;
  }, 0);
};
/** 中線的中段偏離筆畫正中間多遠：往兩側量到外框，取平均。 */
const offCentre = (poly: Point[], m: Point[]) => {
  const off = [3, 4, 5, 6, 7].flatMap((k) => {
    const [p, u] = along(m, (length(m) * k) / 10);
    const n = [-u[1], u[0]];
    const side = [Infinity, Infinity];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const [e, w] = [[b[0] - a[0], b[1] - a[1]], [a[0] - p[0], a[1] - p[1]]];
      const d = e[0] * n[1] - n[0] * e[1];
      const [t, s] = [(e[0] * w[1] - w[0] * e[1]) / d, (n[0] * w[1] - n[1] * w[0]) / d];
      if (d && s >= 0 && s <= 1) side[t >= 0 ? 0 : 1] = Math.min(side[t >= 0 ? 0 : 1], Math.abs(t));
    });
    return Number.isFinite(side[0] + side[1]) ? [(side[0] - side[1]) / 2] : [];
  });
  return off.length ? Math.abs(off.reduce((x, y) => x + y, 0) / off.length) : 0;
};

// 網站寫字用的就是這一支判定，套件沒有公開，從它的原始檔取出來
const file = createRequire(import.meta.url).resolve('hanzi-writer').replace(/[^/]+$/, 'index.cjs.js');
const { parseCharData, strokeMatches } = new Function('module', `${readFileSync(file, 'utf8')}\nreturn { parseCharData, strokeMatches };`)({ exports: {} }) as {
  parseCharData: (char: string, data: object) => object;
  strokeMatches: (user: { points: XY[] }, char: object, stroke: number, options: object) => { isMatch: boolean };
};
const judge = (char: string, medians: Point[][]) => {
  const data = parseCharData(char, { strokes: medians.map(() => 'M 0 0 Z'), medians });
  return (points: XY[], i: number) => strokeMatches({ points }, data, i, { ...quizParamsForStroke(medians, i), isOutlineVisible: true }).isMatch;
};
/** 照第 i 筆寫、往四邊各偏一點、倒著寫、寫成下一筆、偏很遠。 */
const drawings = (medians: Point[][], i: number): [string, XY[]][] => {
  const at = (m: Point[], dx = 0, dy = 0) => m.slice(1).flatMap((q, k) => [0, 1, 2, 3].map((t) => ({ x: m[k][0] + ((q[0] - m[k][0]) * t) / 4 + dx, y: m[k][1] + ((q[1] - m[k][1]) * t) / 4 + dy }))).concat({ x: m[m.length - 1][0] + dx, y: m[m.length - 1][1] + dy });
  const m = medians[i];
  return [['照寫', at(m)], ['偏左', at(m, -60)], ['偏右', at(m, 60)], ['偏上', at(m, 0, 60)], ['偏下', at(m, 0, -60)], ['倒寫', at(m).reverse()], ['偏很遠', at(m, 330, -330)],
    ...(medians[i + 1] ? [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]].map(([dx, dy]): [string, XY[]] => ['寫成下一筆', at(medians[i + 1], dx, dy)]) : [])];
};

describe('補間隔', () => {
  it('取樣的字，同一個字每一課都一樣', () => {
    expect([...wanted].filter((c) => !byChar.has(c))).toEqual([]);
    expect(cards.filter((c) => JSON.stringify(c.strokes) !== JSON.stringify(byChar.get(c.char)!.strokes)).map((c) => `${c.id} ${c.char}`)).toEqual([]);
  });
  it('本來相連的筆畫沒有被拆開', () => {
    expect(Object.entries(sample.joined).flatMap(([char, [was]]) => apart(byChar.get(char)!.strokes, was).map((p) => `${char} ${p}`))).toEqual([]);
  });
  it('該碰到的都碰到：點碰到橫、框裡的橫兩邊碰到框', () => {
    expect(Object.entries(sample.joined).flatMap(([char, [, now]]) => apart(byChar.get(char)!.strokes, now).map((p) => `${char} ${p}`))).toEqual([]);
  });
  it('調過的每一筆，中線的起點和終點都在外形裡（示範的小手才不會停在筆畫外面）', () => {
    // 原本正常的筆畫，99.9% 的端點離外形不到 5.6（整個字高 1024），門檻取 6
    const outside = (poly: Point[], p: Point) => (inside(poly, p) ? 0 : Math.min(...poly.map((a, i) => toSegment(p, a, poly[(i + 1) % poly.length]))));
    const shapes = json('data/stroke-shapes.json').chars as Record<string, Record<string, [string, Point[]]>>;
    const off = Object.entries(shapes).flatMap(([char, list]) => Object.entries(list).flatMap(([n, [outline, median]]) => {
      const poly = polygon(outline);
      const far = Math.max(outside(poly, median[0]), outside(poly, median[median.length - 1]));
      return far > 6 ? [`${char} 第 ${n} 筆 ${far.toFixed(0)}`] : [];
    }));
    expect(off).toEqual([]);
  });
  it('調過的每一筆，中線從筆畫的頭走到尾，而且走在中間（示範和提示才不會從筆畫中段開始）', () => {
    // 門檻是三萬多筆原本正常的筆畫量出來的：兩端 99.9% 起筆差不到 44、收筆差不到 49；直的筆畫 99% 偏離中間不到 8.2，取 10。有彎的筆畫在轉角處量不準，不查偏離
    const shapes = json('data/stroke-shapes.json').chars as Record<string, Record<string, [string, Point[]]>>;
    const off = Object.entries(shapes).flatMap(([char, list]) => Object.entries(list).flatMap(([n, [outline, median]]) => {
      const poly = polygon(outline);
      const [first, last] = [median[0], median[median.length - 1]];
      const straight = Math.hypot(last[0] - first[0], last[1] - first[1]) / length(median) > 0.93;
      const [head, tail, side] = [short(poly, median), short(poly, [...median].reverse()), straight ? offCentre(poly, median) : 0];
      return head > 44 || tail > 49 || side > 10 ? [`${char} 第 ${n} 筆 起筆差 ${head.toFixed(0)} 收筆差 ${tail.toFixed(0)} 偏 ${side.toFixed(0)}`] : [];
    }));
    expect(off).toEqual([]);
  });
  it('短橫沒有被拉斜：傾斜跟補之前差不到 4 度', () => {
    const slope = (path: string) => {   // 外框的主軸，不看中線
      const line = polygon(path).flatMap((a, i, all) => { const b = all[(i + 1) % all.length]; const n = Math.max(1, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); return Array.from({ length: n }, (_, t): Point => [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n]); });
      const [cx, cy] = [0, 1].map((k) => line.reduce((n, p) => n + p[k], 0) / line.length);
      const sum = (f: (x: number, y: number) => number) => line.reduce((n, [x, y]) => n + f(x - cx, y - cy), 0);
      return (Math.atan2(2 * sum((x, y) => x * y), sum((x) => x * x) - sum((_, y) => y * y)) * 90) / Math.PI;
    };
    expect(Object.entries(sample.slope).flatMap(([char, list]) => Object.entries(list).filter(([n, was]) => Math.abs(slope(byChar.get(char)!.strokes[Number(n) - 1]) - was) > 4).map(([n]) => `${char} 第 ${n} 筆`))).toEqual([]);
  });
  it('寫字判定跟補之前一樣：照寫沒有多擋，倒寫、寫錯筆沒有多放過', () => {
    const changed: string[] = [];
    let passed = 0;
    for (const [char, before] of Object.entries(sample.before)) {
      const now = byChar.get(char)!.medians;
      const [old, cur] = [judge(char, before), judge(char, now)];
      const more = now.map(() => 0);   // 每一筆「寫成下一筆」比以前多放過幾次（10 種偏法，容許 1 次）
      now.forEach((_, i) => [before, now].forEach((shape) => drawings(shape, i).forEach(([how, points]) => {
        const ok = cur(points, i);
        if (how === '寫成下一筆') { more[i] += Number(ok) - Number(old(points, i)); return; }
        // 照新位置偏一點寫，以前擋、現在過：那一筆真的移過去了，本來就該過
        if (ok !== old(points, i) && !(ok && shape === now && how.startsWith('偏') && how !== '偏很遠')) changed.push(`${char} 第 ${i + 1} 筆 ${how}`);
        if (how === '照寫') { expect(ok, `${char} 第 ${i + 1} 筆照寫`).toBe(true); passed++; }
        if (how === '倒寫') expect(ok, `${char} 第 ${i + 1} 筆倒寫`).toBe(false);
      })));
      more.forEach((n, i) => { if (n > 1) changed.push(`${char} 第 ${i + 1} 筆 寫成下一筆多放過 ${n} 次`); });
    }
    expect(passed).toBeGreaterThan(300);
    expect(changed).toEqual([]);
  });
});

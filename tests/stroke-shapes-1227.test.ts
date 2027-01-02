// 字形照教育部標準：換了筆順資料之後，常見部件的寫法不可以退回去（兩點的次、穿過去的化、匕頭的真、兩橫的肉月…）。
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Lesson } from '../src/data/types';

type Point = [number, number];
type Median = Point[];
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const cards = readdirSync('public/content').filter((f) => /\d\d\.json$/.test(f))
  .flatMap((f) => (json(`public/content/${f}`) as Lesson).chars.map((c) => ({ id: f.slice(0, -5), char: c.char, strokes: c.hanziWriter.strokes, medians: c.hanziWriter.medians as Median[] })));
const byChar = new Map<string, typeof cards>();
for (const c of cards) byChar.set(c.char, [...(byChar.get(c.char) ?? []), c]);

/** '擺14' → 每一課的「擺」和第 14 筆。找不到字就算錯，名單才不會悄悄變空。 */
const each = (list: string, ok: (stroke: Median, all: Median[], k: number) => boolean) =>
  [...list.matchAll(/(\D)(\d+)/g)].flatMap(([, char, n]) => {
    const found = byChar.get(char) ?? [];
    return found.length ? found.filter((c) => !ok(c.medians[+n - 1], c.medians, +n - 1)).map((c) => `${c.id} ${char} 第 ${n} 筆`) : [`沒有 ${char}`];
  });
const go = (m: Median): Point => [m[m.length - 1][0] - m[0][0], m[m.length - 1][1] - m[0][1]];
const right = (m: Median) => Math.max(...m.map((p) => p[0]));
/** 由左往右的橫，不是往下的點，也不是由右往左的撇。 */
const flat = (m: Median) => go(m)[0] > 0 && Math.abs(go(m)[1]) < go(m)[0] * 0.3;
const rising = (m: Median) => go(m)[0] > 0 && go(m)[1] > go(m)[0] * 0.3;
const dot = (m: Median) => go(m)[0] > 0 && go(m)[1] < 0;
const cross = (a: Median, b: Median) => a.slice(1).some((q, i) => b.slice(1).some((s, j) => {
  const side = (u: Point, v: Point, w: Point) => Math.sign((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]));
  const [p, r] = [a[i], b[j]];
  return side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0;
}));

describe('字形照教育部標準', () => {
  it('次的左邊是兩橫，不是兩點', () => {
    expect(each('次2姿2資2', (m, all, k) => flat(all[k - 1]) && flat(m))).toEqual([]);
  });
  it('化的撇不穿過豎彎鉤', () => {
    expect(each('化4花8貨4', (m, all, k) => !cross(m, all[k - 1]))).toEqual([]);
  });
  it('真的上面是「十」，不是匕', () => {
    expect(each('真2鎮10巔5顛2', (m, all, k) => flat(all[k - 1]) && Math.abs(go(m)[1]) > Math.abs(go(m)[0]) && cross(m, all[k - 1]))).toEqual([]);
  });
  it('肉月裡面是一點一提，不是兩橫，提不穿出右邊', () => {
    expect(each('擺14瑚13筋10肚4肢4胖4胸4脖4脾4腕4腳4膽4臉4蝴15豚4贏17龍9肺4膝4肌4腮4膛4腸4湖12腫4胞4攏12腰4膾4胎4嚨12脹4膠4能6腿4撒11腦4膀4腹4肝4膩4臘4脈4脆4胡9葫13糊15鵑7股4脂4臊4膜4', (m, all, k) => dot(all[k - 1]) && rising(m) && right(m) <= right(all[k - 2]))).toEqual([]);
  });
  it('令、今、食的人字底下是短橫，不是點', () => {
    expect(each('令3冷5鈴11領3齡18聆9今3含3吟6貪3念3琴11蔭10食3飯3飲3飽3飾3餅3餃3餒3餓3餘3餐10館3饒3飢3餵3蝕3養9飧6倉3搶6創3艙9蒼7', (m) => flat(m))).toEqual([]);
  });
  it('旨、疑、泥、比的匕，第一筆由左往右平平的', () => {
    expect(each('旨1指4鰭16疑1礙6呢7泥7背4紫5混10昆7屁6態7擺17熊9', (m) => flat(m))).toEqual([]);
  });
  it('穴的第五筆是豎彎，不是點', () => {
    expect(each('究5空5穿5突5窗5窘5窄5控8挖8深7探7滾7', (m) => { const [a, b] = [m[m.length - 2], m[m.length - 1]]; return go(m)[1] < 0 && b[0] > a[0] && Math.abs(b[1] - a[1]) < b[0] - a[0]; })).toEqual([]);
  });
  it('髟先寫豎；虛、噓的下半先寫中間兩豎；孵的卵先寫長撇再寫點', () => {
    const upright = (m: Median) => Math.abs(go(m)[1]) > Math.abs(go(m)[0]) * 2;
    expect(each('髮1鬆1鬍1鬚1鬟1', (m, all) => upright(m) && flat(all[1]))).toEqual([]);
    expect(each('虛7噓10', (m, all, k) => upright(m) && upright(all[k + 1]) && m[0][0] < all[k + 1][0][0] && all[k + 2][0][0] < m[0][0])).toEqual([]);
    expect(each('孵3', (m, all, k) => go(m)[0] < 0 && Math.abs(go(m)[1]) > 300 && dot(all[k + 1]))).toEqual([]);
  });
});

describe('最後一批換掉的字', () => {
  const upright = (m: Median) => go(m)[1] < 0 && Math.abs(go(m)[1]) > Math.abs(go(m)[0]) * 2;
  it('骨字頭先寫橫再寫豎，下面是一點一提', () => {
    expect(each('骨3骸3體3髒3滑6', (m, all, k) => flat(m) && upright(all[k + 1]))).toEqual([]);
    expect(each('骨10骸10體10髒10滑13', (m, all, k) => dot(all[k - 1]) && rising(m) && right(m) <= right(all[k - 2]))).toEqual([]);
  });
  it('流、梳右下最後一筆往右收，沒有往上勾', () => {
    expect(each('流9疏11蔬15梳10荒10慌13', (m) => { const low = Math.min(...m.map((p) => p[1])); return go(m)[0] > 0 && m[m.length - 1][1] - low < 40; })).toEqual([]);
  });
  it('殺、剎左下是撇、豎彎、點，中間的豎沒有勾', () => {
    expect(each('殺4剎4', (m, all, k) => upright(m) && m[m.length - 1][1] === Math.min(...m.map((p) => p[1])) && go(all[k + 1])[0] < 0 && go(all[k + 2])[0] > 0 && dot(all[k + 3]))).toEqual([]);
  });
});

describe('改過的筆畫', () => {
  const shapes = json('data/stroke-shapes.json').chars as Record<string, Record<string, [string, Median]>>;
  it('data/stroke-shapes.json 的每一筆，每一課都用上了', () => {
    const wrong = Object.entries(shapes).flatMap(([char, list]) => (byChar.get(char) ?? [{ id: '沒有這個字', char, strokes: [], medians: [] }])
      .filter((c) => Object.entries(list).some(([n, [outline, median]]) => c.strokes[+n - 1] !== outline || JSON.stringify(c.medians[+n - 1]) !== JSON.stringify(median)))
      .map((c) => `${c.id} ${char}`));
    expect(Object.keys(shapes).length).toBeGreaterThan(600);
    expect(wrong).toEqual([]);
  });
  it('換掉的字，沒有任何一筆跟原來那份資料的座標相同', () => {
    const replaced = json('tests/fixtures/stroke-replaced.json') as Record<string, string>;   // 只存原來每一筆的指紋，不存座標
    const print = (m: Median) => createHash('sha256').update(JSON.stringify(m)).digest('hex').slice(0, 8);
    const same = Object.entries(replaced).flatMap(([char, old]) => (byChar.get(char) ?? []).flatMap((c) => c.medians.flatMap((m, i) => (old.split(' ').includes(print(m)) ? [`${c.id} ${char} 第 ${i + 1} 筆`] : []))));
    expect(Object.keys(replaced).length).toBe(701);
    expect(same).toEqual([]);
  });
  it('沒有任何一筆是舊筆畫平移、縮放（寬高分開也算）、旋轉來的', () => {
    // 指紋 11 位元組一筆：外框結構的雜湊 3 ＋ 節點離中心的距離 8（先除掉位置、寬高、角度）；只能比對，還原不出線條。
    const bytes = Buffer.from(readFileSync('tests/fixtures/stroke-old-prints.txt', 'utf8'), 'base64');
    const olds = new Map<string, number[][]>();
    for (let i = 0; i < bytes.length; i += 11) {
      const kind = bytes.subarray(i, i + 3).toString('hex');
      olds.set(kind, [...(olds.get(kind) ?? []), [...bytes.subarray(i + 3, i + 11)]]);
    }
    const print = (outline: string): [string, number[]] => {
      const kind = createHash('sha256').update(outline.replace(/[^A-Z]/g, '')).digest('hex').slice(0, 6);
      const v = (outline.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
      const pts = v.flatMap((x, i) => (i % 2 ? [] : [[x, v[i + 1]]]));
      const mean = (f: (p: number[]) => number) => pts.reduce((sum, p) => sum + f(p), 0) / pts.length;
      const [cx, cy] = [mean((p) => p[0]), mean((p) => p[1])];
      const [a, b, c] = [mean((p) => (p[0] - cx) ** 2), mean((p) => (p[1] - cy) ** 2), mean((p) => (p[0] - cx) * (p[1] - cy))];
      const far = ([x, y]: number[]) => Math.sqrt(Math.max(0, (b * (x - cx) ** 2 - 2 * c * (x - cx) * (y - cy) + a * (y - cy) ** 2) / (a * b - c * c)));
      return [kind, Array.from({ length: 8 }, (_, k) => Math.round(far(pts[Math.floor((k * pts.length) / 8)]) * 64))];
    };
    const near = (outline: string) => {
      const [kind, mine] = print(outline);
      return Math.min(999, ...(olds.get(kind) ?? []).map((o) => Math.max(...o.map((q, k) => Math.abs(q - mine[k])))));
    };
    // 量過：舊筆畫隨便縮放旋轉都在 5 以內，新來源的筆畫最近的也有 10。
    const seen = new Map<string, number>();
    const hit = cards.flatMap((c) => c.strokes.flatMap((s, i) => {
      if (!seen.has(s)) seen.set(s, near(s));
      return seen.get(s)! <= 7 ? [`${c.id} ${c.char} 第 ${i + 1} 筆`] : [];
    }));
    expect(bytes.length / 11).toBeGreaterThan(20000);
    // 比對本身有沒有效：拿一筆現在的，寬高分開縮放再轉 20 度，要認得出是同一筆
    const [sample] = cards[0].strokes; const [kind, plain] = print(sample); let k = 0; let x = 0;
    const bent = sample.replace(/-?\d+(\.\d+)?/g, (v) => { if (k++ % 2 === 0) { x = +v * 1.4; return `@${x}`; } const y = +v * 0.7; return `${x * 0.94 - y * 0.34} ${x * 0.34 + y * 0.94}`; }).replace(/@\S+ /g, '');
    expect(print(bent)[0]).toBe(kind);
    expect(Math.max(...print(bent)[1].map((v, i) => Math.abs(v - plain[i])))).toBeLessThanOrEqual(5);
    expect(hit).toEqual([]);
  });
});

it('逐字核對的紀錄：看過的字都在課本裡，更正過的 8 個字有寫清楚', () => {
  const review = json('data/stroke-review.json') as { viewed: { when: string; chars: string }[]; corrected: Record<string, string>; who: string; source: string };
  // 看板卡1584：when 是逐字核對的紀錄日期，只驗格式不寫死年份，
  // 之後年份的核對紀錄（例如 2027 年補核）不該讓這支測試變紅。
  expect(review.viewed.every((v) => /^\d{4}-\d{2}-\d{2}/.test(v.when) && [...v.chars].every((c) => byChar.has(c)))).toBe(true);
  expect(Object.keys(review.corrected).join('')).toBe('謠螞孵髮鬆鬍虛噓');
  const seen = review.viewed.map((v) => v.chars).join('');
  for (const c of Object.keys(review.corrected)) expect(seen, c).toContain(c);
});

// 幼稚園ㄅㄆㄇ：產生第 1 關教材（public/content/bpmf-01.json、index.json）。
// 筆畫數依教育部注音符號說明（ㄅ 1 畫、ㄆ 2 畫、ㄇ 2 畫且末筆無鉤）。
// 筆形是自己畫的單線字（照標楷體字形描中線），不取用任何字型檔；座標是 1024 方格、y 向下。
import { writeFileSync, mkdirSync } from 'node:fs';
const HW = 46;            // 筆畫半寬
const SCALE = 1.1, CX = 512, CY0 = 500, CY1 = 512;

const SYMBOLS = [
  { char: 'ㄅ', key: 'b', read: '玻', word: '爸爸', strokes: [
    [[350,172],[318,250],[282,330],[250,402],[262,428],[330,418],[470,388],[610,356],[700,338],[738,352],[742,400],[726,500],[694,610],[648,700],[598,762],[556,778],[510,766],[462,738]],
  ] },
  { char: 'ㄆ', key: 'p', read: '坡', word: '蘋果', strokes: [
    [[356,172],[326,250],[296,340],[278,418],[292,444],[380,424],[520,384],[640,346],[688,334],[700,356],[672,420],[610,520],[540,620],[450,712],[350,786],[262,830]],
    [[380,540],[470,590],[570,652],[660,726],[740,806]],
  ] },
  { char: 'ㄇ', key: 'm', read: '摸', word: '媽媽', strokes: [
    [[244,282],[252,400],[262,540],[274,716]],
    [[256,318],[400,288],[560,262],[706,244],[738,262],[742,400],[738,580],[728,768]],
  ] },
];

const tf = ([x, y]) => [CX + (x - CX) * SCALE, CY1 + (y - CY0) * SCALE];
function chaikin(pts, rounds = 2) {
  let p = pts;
  for (let r = 0; r < rounds; r++) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1];
      q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}
function resample(pts, step = 12) {
  const out = [pts[0]]; let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const len = Math.hypot(bx - ax, by - ay); let d = step - carry;
    while (d <= len) { out.push([ax + (bx - ax) * d / len, ay + (by - ay) * d / len]); d += step; }
    carry = len - (d - step);
  }
  const last = pts[pts.length - 1]; const e = out[out.length - 1];
  if (Math.hypot(last[0] - e[0], last[1] - e[1]) > 2) out.push(last);
  return out;
}
function outline(center) {
  const n = center.length, L = [], R = [];
  const tan = (i) => { const a = center[Math.max(0, i - 1)], b = center[Math.min(n - 1, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < n; i++) { const [tx, ty] = tan(i); L.push([center[i][0] - ty * HW, center[i][1] + tx * HW]); R.push([center[i][0] + ty * HW, center[i][1] - tx * HW]); }
  const cap = (c, from, cw) => { const a0 = Math.atan2(from[1] - c[1], from[0] - c[0]); const pts = []; for (let k = 1; k < 8; k++) { const a = a0 + (cw ? 1 : -1) * Math.PI * k / 8; pts.push([c[0] + Math.cos(a) * HW, c[1] + Math.sin(a) * HW]); } return pts; };
  const poly = [...L, ...cap(center[n - 1], L[n - 1], false), ...R.reverse(), ...cap(center[0], R[R.length - 1], false)];
  return poly;
}
const toData = ([x, y]) => [Math.round(x), Math.round(900 - y)];
function build(sym) {
  const strokes = [], medians = [];
  for (const raw of sym.strokes) {
    const center = resample(chaikin(raw.map(tf)), 12);
    const poly = outline(center).map(toData);
    strokes.push('M ' + poly.map(([x, y]) => `${x} ${y}`).join(' L ') + ' Z');
    const step = Math.max(1, Math.floor(center.length / 9));
    const med = center.filter((_, i) => i % step === 0); if (med[med.length - 1] !== center[center.length - 1]) med.push(center[center.length - 1]);
    medians.push(med.map(toData));
  }
  return { strokes, medians };
}
const chars = SYMBOLS.map((s) => ({
  char: s.char, zhuyin: '', radical: '', strokeCount: s.strokes.length, hanziWriter: build(s), strokeCheck: true, strokeNote: null,
  words: [], sentences: [], say: `[[audio/bpmf/sym-${s.key}.mp3]]${s.word}`, word: s.word, audioKey: s.key,
  otherReadings: [], gloss: [], mainWord: null, moreWords: [], textbookWords: [],
}));
const opts = SYMBOLS.map((s) => s.char);
const order = [0, 2, 1, 2, 0];
const items = order.map((i, n) => { const s = SYMBOLS[i]; const o = [...opts]; for (let k = 0; k < n; k++) o.push(o.shift());
  return { sentence: s.read, say: `[[audio/bpmf/sym-${s.key}.mp3]]${s.word}`, blank: 0, answer: s.char, options: o, pic: '', art: s.word, ruby: [{ c: s.char, z: null }] }; });
const lesson = { id: 'bpmf-01', version: '注音', grade: 1, term: '上', lesson: 1, title: '認識ㄅㄆㄇ', theme: 'ㄅ、ㄆ、ㄇ：爸爸、蘋果、媽媽', groups: [opts], chars,
  quizzes: [{ afterChars: opts, items }], story: { title: '', pages: [] } };
const index = { versions: [{ id: 'bpmf', name: '注音符號', open: true }], grades: [{ grade: 1, open: true, lessonCount: 1, charCount: 3, terms: [{ term: '上', lessons: [
  { id: 'bpmf-01', term: '上', lesson: 1, title: '認識ㄅㄆㄇ', chars: 'ㄅㄆㄇ', ready: true, theme: 'ㄅ、ㄆ、ㄇ：爸爸、蘋果、媽媽', file: 'content/bpmf-01.json' },
  { id: 'bpmf-02', term: '上', lesson: 2, title: '認識ㄈㄉㄊㄋ', chars: 'ㄈㄉㄊㄋ', ready: false },
  { id: 'bpmf-03', term: '上', lesson: 3, title: '認識ㄌㄍㄎㄏ', chars: 'ㄌㄍㄎㄏ', ready: false },
] }] }] };
mkdirSync('public/content', { recursive: true });
writeFileSync('public/content/bpmf-01.json', JSON.stringify(lesson));
writeFileSync('public/content/index.json', JSON.stringify(index));
console.log('ok', chars.map((c) => `${c.char}:${c.strokeCount}畫`).join(' '));

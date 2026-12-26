// 幼稚園ㄅㄆㄇ：產生第 1～10 關教材（public/content/bpmf-*.json、index.json）。
// 筆畫數依教育部注音符號說明（ㄅ 1 畫、ㄆ 2 畫、ㄇ 2 畫且末筆無鉤）。
// 筆形是自己畫的單線字（看著官方字形自己畫中線），不取用任何字型檔或官方筆順檔；座標是 1024 方格、y 向下。
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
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
  // 第 2、3 關：筆畫數、先後、每一筆包含哪幾段，逐個對過教育部《國語注音符號手冊》聲符／韻符說明表的分步圖。
  { char: 'ㄧ', key: 'i', read: '衣', word: '衣服', strokes: [
    [[252,505],[432,498],[612,490],[777,485]],
  ] },
  { char: 'ㄚ', key: 'a', read: '啊', word: '鴨子', strokes: [
    [[302,245],[412,325],[507,400]],
    [[712,230],[612,315],[512,400]],
    [[512,395],[512,580],[512,775]],
  ] },
  { char: 'ㄊ', key: 't', read: '特', word: '兔子', strokes: [
    [[262,465],[422,450],[592,440],[752,430]],
    [[522,260],[502,360],[472,460],[432,570],[387,665],[357,720],[442,715],[552,690],[652,670]],
    [[622,580],[672,655],[712,720]],
  ] },
  { char: 'ㄉ', key: 'd', read: '得', word: '大象', strokes: [
    [[377,230],[342,310],[292,405],[417,395],[567,375],[692,360],[737,390],[727,480],[692,590],[632,700],[567,760],[512,755],[467,705]],
    [[502,420],[472,510],[412,610],[342,680],[277,725]],
  ] },
  { char: 'ㄨ', key: 'u', read: '屋', word: '烏龜', strokes: [
    [[702,245],[652,360],[572,480],[472,600],[352,700],[222,760]],
    [[287,305],[417,390],[552,490],[672,620],[777,735]],
  ] },
  { char: 'ㄠ', key: 'ao', read: '凹', word: '小貓', strokes: [
    [[522,230],[452,310],[372,390],[302,455],[382,490],[482,535]],
    [[667,365],[582,450],[482,550],[382,650],[292,740],[417,720],[542,705],[667,690]],
    [[642,590],[692,680],[722,760]],
  ] },
  { char: 'ㄝ', key: 'eh', read: '耶', word: '葉子', strokes: [
    [[237,485],[422,470],[612,455],[782,445]],
    [[627,240],[622,430],[612,630]],
    [[367,260],[377,430],[382,590],[402,690],[442,740],[567,745],[727,735]],
  ] },
  { char: 'ㄌ', key: 'l', read: '勒', word: '老師', strokes: [
    [[357,240],[327,320],[287,405],[417,395],[582,370],[707,355],[742,390],[732,510],[692,640],[632,730],[572,765],[532,755],[497,715]],
    [[562,220],[532,360],[482,490],[402,620],[272,745]],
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
// 第 4～10 關：對照教育部手冊逐筆重畫的圓角單線，統一留出寫字邊距。
const laterSymbols = JSON.parse(readFileSync(new URL('../../docs/bpmf/strokes-l4-10.json', import.meta.url), 'utf8'));
for (const sym of laterSymbols) {
  if (sym.strokes.length !== sym.strokeCount) throw new Error(`${sym.char} 筆畫數不符`);
}
const fitLater = ([x, y]) => [512 + (x - 512) * 0.82, 512 + (y - 512) * 0.82];
function build(sym) {
  const strokes = [], medians = [];
  for (const raw of sym.strokes) {
    const center = resample(chaikin(raw.map(sym.strokeCount === undefined ? tf : fitLater)), 12);
    const poly = outline(center).map(toData);
    strokes.push('M ' + poly.map(([x, y]) => `${x} ${y}`).join(' L ') + ' Z');
    const step = Math.max(1, Math.floor(center.length / 9));
    const med = center.filter((_, i) => i % step === 0); if (med[med.length - 1] !== center[center.length - 1]) med.push(center[center.length - 1]);
    medians.push(med.map(toData));
  }
  return { strokes, medians };
}
const LESSONS = [
  { id: 'bpmf-01', lesson: 1, chars: 'ㄅㄆㄇ' },
  { id: 'bpmf-02', lesson: 2, chars: 'ㄧㄚㄊㄉ' },
  { id: 'bpmf-03', lesson: 3, chars: 'ㄨㄠㄝㄌ' },
  { id: 'bpmf-04', lesson: 4, chars: 'ㄏㄩㄢㄈ' },
  { id: 'bpmf-05', lesson: 5, chars: 'ㄋㄐㄓㄘ' },
  { id: 'bpmf-06', lesson: 6, chars: 'ㄜㄟㄒㄔ' },
  { id: 'bpmf-07', lesson: 7, chars: 'ㄕㄗㄤㄍ' },
  { id: 'bpmf-08', lesson: 8, chars: 'ㄛㄞㄡㄑ' },
  { id: 'bpmf-09', lesson: 9, chars: 'ㄖㄥㄎㄙ' },
  { id: 'bpmf-10', lesson: 10, chars: 'ㄣㄦ' },
];
const bySym = new Map([...SYMBOLS, ...laterSymbols].map((s) => [s.char, s]));
// #770：例詞完整注音（鴨子ㄧㄚ ˙ㄗ），測驗選項不得含出現在例詞注音裡的非答案符號
// （如鴨子題的ㄧ、大象題的ㄧ/ㄚ），否則是第二個合理答案。
const wordZhuyin = new Map(JSON.parse(readFileSync(new URL('../../src/data/bpmf-image-memory.json', import.meta.url), 'utf8')).map((r) => [r.word, r.wordZhuyin.join('')]));
// 小測驗每題 4 個選項：這一關不夠就從前面學過的關卡補（第 1 關只學過 3 個，沒有可以補的）。
// 補的符號不能出現在例詞注音裡，也不能跟答案念起來像（同一組裡的都算像）。
const QUIZ_OPTIONS = 4;
const SOUND_ALIKE = ['ㄅㄆㄇㄈㄛㄡㄨ', 'ㄉㄊㄋㄌㄍㄎㄏㄜ', 'ㄐㄑㄒㄧㄩ', 'ㄓㄔㄕㄖㄗㄘㄙ', 'ㄞㄟㄝ', 'ㄠㄡㄛㄨ', 'ㄚㄢㄤㄣㄥ', 'ㄣㄥㄦㄜ', 'ㄈㄏ', 'ㄖㄌㄦ', 'ㄣㄋ', 'ㄐㄑㄒㄓㄔㄕㄗㄘㄙ'];
const soundAlike = (a, b) => SOUND_ALIKE.some((g) => g.includes(a) && g.includes(b));
function addLearned(options, sym, learned, turn) {
  const pool = learned.filter((c) => !options.includes(c) && !soundAlike(c, sym.char) && !wordZhuyin.get(sym.word)?.includes(c));
  const rotated = pool.map((_, i) => pool[(i * 5 + turn * 3) % pool.length]).filter((c, i, all) => all.indexOf(c) === i);
  const out = [...options], candidates = [...new Set([...rotated, ...pool])];
  // 補的兩個彼此也盡量不像；前面學過的太少（第 2 關）才放寬
  for (const strict of [true, false]) for (const c of candidates) {
    if (out.length >= QUIZ_OPTIONS) return out;
    if (!out.includes(c) && !(strict && out.slice(options.length).some((x) => soundAlike(x, c)))) out.push(c);
  }
  return out;
}
const QUIZ_ORDER = { 2: [0, 1, 0, 1, 0], 3: [0, 2, 1, 2, 0], 4: [0, 2, 1, 3, 2, 0] };
mkdirSync('public/content', { recursive: true });
const indexLessons = [];
for (const L of LESSONS) {
  const syms = [...L.chars].map((c) => bySym.get(c));
  if (syms.some((s) => !s)) throw new Error(`${L.id} 有符號沒有筆順資料`);
  const chars = syms.map((s) => ({
    char: s.char, zhuyin: '', radical: '', strokeCount: s.strokes.length, hanziWriter: build(s), strokeCheck: true, strokeNote: null,
    words: [], sentences: [], say: `[[audio/bpmf/sym-${s.key}.mp3]]${s.word}`, word: s.word, audioKey: s.key,
    otherReadings: [], gloss: [], mainWord: null, moreWords: [], textbookWords: [],
  }));
  const opts = syms.map((s) => s.char);
  const learned = LESSONS.filter((x) => x.lesson < L.lesson).flatMap((x) => [...x.chars]);
  const items = QUIZ_ORDER[syms.length].map((i, n) => { const s = syms[i]; const o = addLearned(opts.filter((c) => c === s.char || !wordZhuyin.get(s.word)?.includes(c)), s, learned, n); for (let k = 0; k < n; k++) o.push(o.shift());
    return { sentence: s.read, say: `[[audio/bpmf/sym-${s.key}.mp3]]${s.word}`, blank: 0, answer: s.char, options: o, pic: '', art: s.word, ruby: [{ c: s.char, z: null }] }; });
  const title = `認識${L.chars}`, theme = `${opts.join('、')}：${syms.map((s) => s.word).join('、')}`;
  const lesson = { id: L.id, version: '注音', grade: 1, term: '上', lesson: L.lesson, title, theme, groups: [opts], chars,
    quizzes: [{ afterChars: opts, items }], story: { title: '', pages: [] } };
  writeFileSync(`public/content/${L.id}.json`, JSON.stringify(lesson));
  indexLessons.push({ id: L.id, term: '上', lesson: L.lesson, title, chars: L.chars, ready: true, theme, file: `content/${L.id}.json` });
  console.log('ok', L.id, chars.map((c) => `${c.char}:${c.strokeCount}畫`).join(' '));
}
const index = { versions: [{ id: 'bpmf', name: '注音符號', open: true }], grades: [{ grade: 1, open: true, lessonCount: LESSONS.length,
  charCount: LESSONS.reduce((a, L) => a + [...L.chars].length, 0), terms: [{ term: '上', lessons: indexLessons }] }] };
writeFileSync('public/content/index.json', JSON.stringify(index));

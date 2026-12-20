// 看板 #434翰林3上測驗遮字修復：hanlin-g3-a 12 課 314 題 ruby 為空、
// blank 指向題幹中的 □，check_voice 報「測驗遮字設定不符」，測驗頁長題幹 ruby 也溢出。
// 修法（同翰林5格式）：原題幹存 stem，sentence 改為填入答案的純句，
// blank 對齊答案字，ruby 逐字標注 sentence（注音選擇 ruby[blank].z 對齊答案注音）。
// 純句 314 句語音皆已收錄，check_voice 未收錄不增加。
// 用法（repo 根目錄）：node scripts/fix-hanlin-g3a-quiz-ruby.mjs
// 可重跑：已修題目（有 stem 且 ruby[blank] 對齊）不重複改。
import { readFileSync, writeFileSync} from 'node:fs';
import { dirname, join} from 'node:path';
import { fileURLToPath} from 'node:url';

const CHAR_DEFAULT = {
著: '˙ㄓㄜ', 給: 'ㄍㄟˇ', 嗎: '˙ㄇㄚ', 啊: '˙ㄚ', 呀: '˙ㄧㄚ', 還: 'ㄏㄞˊ', 樂: 'ㄌㄜˋ',
覺: 'ㄐㄧㄠˋ', 長: 'ㄓㄤˇ', 種: 'ㄓㄨㄥˇ', 得: 'ㄉㄜˊ', 為: 'ㄨㄟˋ', 空: 'ㄎㄨㄥ', 看: 'ㄎㄢˋ',
地: 'ㄉㄧˋ', 的: '˙ㄉㄜ', 了: '˙ㄌㄜ', 麼: '˙ㄇㄜ', 呢: '˙ㄋㄜ', 什: 'ㄕㄣˊ', 沒: 'ㄇㄟˊ',
都: 'ㄉㄡ', 子: 'ㄗˇ', 頭: 'ㄊㄡˊ', 和: 'ㄏㄜˊ',
};
const isHan = (c) => c >= '一' && c <= '鿿';

/** 與 tools/build_hanlin_g3.py annotate() 相同邏輯：詞典最長詞優先，其次課內注音、字典首讀。 */
export function makeAnnotate(dict) {
const WD = new Map(Object.entries(dict.WD).map(([w, z]) => [w, z.split('.')]));
const wdMax = Math.max(...[...WD.keys()].map((w) => [...w].length));
const ZYT = dict.ZYT;
return function annotate(text, lessonZhuyin = {}) {
const chars = [...text];
const out = new Array(chars.length).fill(null);
let i = 0;
while (i < chars.length) {
let hit = 0;
for (let k = Math.min(wdMax, chars.length - i); k > 1; k--) {
const w = chars.slice(i, i + k).join('');
if (WD.has(w) && WD.get(w).length === k) {
WD.get(w).forEach((z, j) => { out[i + j] = z;});
hit = k;
break;
}
}
if (hit) { i += hit; continue;}
const ch = chars[i];
if (lessonZhuyin[ch]) out[i] = lessonZhuyin[ch];
else if (ZYT[ch]) out[i] = CHAR_DEFAULT[ch]?? ZYT[ch][0];
i++;
}
chars.forEach((ch, k) => {
if (isHan(ch) && out[k] === null) throw new Error(`沒有注音：${ch}（${text}）`);
});
return chars.map((ch, k) => ({ c: ch, z: out[k]}));
};
}

function expectCharOf(item) {
return item.type === '注音選擇' || item.type === '拼句'
? [...item.target][0]
: [...item.answer][0];
}

/** 修一題：回傳 true 表示有改。blank 字必須與答案（注音選擇/拼句為 target 字）對齊，否則丟錯。 */
export function fixQuizItem(item, annotate, lessonZhuyin = {}) {
const expectChar = expectCharOf(item);
if (item.stem && item.ruby?.[item.blank]?.c === expectChar) return false;
const stem = item.stem?? item.sentence;
let sentence;
let blank;
const cloze = (fill) => {
const m = stem.match(/：([^：]*□[^：]*)$/);
if (!m) throw new Error(`題幹無句中 □：${item.id} ${stem}`);
blank = [...m[1].slice(0, m[1].indexOf('□'))].length;
return m[1].replace('□', fill);
};
if (item.type === '認字選擇' || item.type === '選詞填空' || item.type === '聽寫') {
sentence = cloze(item.answer);
} else if (item.type === '注音選擇') {
sentence = cloze(item.target);
} else if (item.type === '拼詞') {
sentence = item.answer;
blank = 0;
} else if (item.type === '拼句') {
sentence = item.answer;
blank = [...sentence.slice(0, sentence.indexOf(item.target))].length;
if (!sentence.includes(item.target)) throw new Error(`拼句答案無 target：${item.id} ${sentence}`);
} else {
throw new Error(`未知題型：${item.id} ${item.type} ${stem}`);
}
const ruby = annotate(sentence, lessonZhuyin);
if (item.type === '注音選擇') ruby[blank].z = item.answer;
if (ruby[blank]?.c!== expectChar) {
throw new Error(`blank 對齊失敗：${item.id} ruby[${blank}]=${ruby[blank]?.c} expect=${expectChar}`);
}
item.stem = stem;
item.sentence = sentence;
item.blank = blank;
item.ruby = ruby;
return true;
}

/** 驗一題遮字對齊：回傳錯誤陣列（空=通過）。供測試與故意改錯驗證。 */
export function validateQuizItem(item) {
const errors = [];
const expectChar = expectCharOf(item);
const at = item.ruby?.[item.blank];
if (!item.stem) errors.push(`${item.id} 缺 stem`);
if (!at) errors.push(`${item.id} ruby[blank] 不存在 blank=${item.blank}`);
else if (at.c!== expectChar) errors.push(`${item.id} blank 字 ${at.c}!= 答案字 ${expectChar}`);
if (item.type === '注音選擇' && at && at.z!== item.answer) {
errors.push(`${item.id} blank 注音 ${at.z}!= 答案 ${item.answer}`);
}
if ((item.ruby?? []).map((r) => r.c).join('')!== item.sentence) {
errors.push(`${item.id} ruby 與 sentence 不符`);
}
for (const r of item.ruby?? []) {
if (isHan(r.c) &&!r.z) errors.push(`${item.id} ruby ${r.c} 缺注音`);
}
return errors;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const annotate = makeAnnotate(readJson('data/zhuyin-dict.json'));
const source = readJson('data/expansion/hanlin-g3-source.json');
let total = 0;
for (const L of source.lessons.filter((l) => l.id.startsWith('hanlin-g3-a-'))) {
const rel = `public/content/${L.id}.json`;
const lesson = readJson(rel);
let changed = 0;
const items = lesson.quizzes.flatMap((quiz) => quiz.items ?? [quiz]);
for (const item of items) {
if (fixQuizItem(item, annotate, L.zhuyin)) changed++;
}
// 原本 12 課皆單組全題，測驗進度軌溢出手機寬；照其他冊依生字 groups 分組
// （target 任一字所屬組），空組不建測驗。
const grouped = lesson.groups.map((group) => ({ afterChars: group, items: [] }));
for (const item of items) {
let gi = -1;
for (const c of item.target) {
gi = lesson.groups.findIndex((group) => group.includes(c));
if (gi >= 0) break;
}
if (gi < 0) throw new Error(`target 無所屬 group：${item.id} ${item.target}`);
grouped[gi].items.push(item);
}
const quizzes = grouped.filter((quiz) => quiz.items.length);
const regrouped = JSON.stringify(quizzes) !== JSON.stringify(lesson.quizzes);
if (regrouped) lesson.quizzes = quizzes;
if (changed || regrouped) writeFileSync(join(root, rel), JSON.stringify(lesson, null, 1));
console.log(`${L.id}: 修 ${changed} 題，分 ${lesson.quizzes.length} 組（${lesson.quizzes.map((q) => q.items.length).join('/')}）`);
total += changed;
}
console.log(`合計修 ${total} 題`);
}

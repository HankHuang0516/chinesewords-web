// 看板 #1060 Dot 複審：QuizBank 選錯三段入口缺音逐入口對帳。
// 全課 quizBank 每題 runtime 選項（quizBankChoices 同邏輯：無選項題以本課
// 生字種子挑 3 干擾字）逐一分類單字／詞（2-7字）／句（8字以上）／注音，
// 照 sayWrongCard 實際查法判有無錄音：
//   單字：候選「字（題目ruby或本課字注音）」＋同讀音本課 say，查 common＋本課 index
//   詞／句／注音：選項文字（句尾標點變體同 recordingTexts）查 common＋本課 index
// 缺錄音＝選錯只念重試詞（Mac 定案），不退 TTS 冒充。
// 用法：node scripts/board1060-quizbank-missing.mjs
//   （寫 docs/voice/board1060-quizbank-missing.csv，印對帳摘要）
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const indexFiles = (scope) => {
  const p = join(root, 'public/voice', scope, 'index.json');
  return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')).files ?? {}) : {};
};
const common = indexFiles('common');
const recordingTexts = (text) => {
  const bare = text.replace(/[。！？]+$/u, '');
  return bare ? [...new Set([text, bare, `${bare}。`, `${bare}！`, `${bare}？`])] : [text];
};
// src/data/quiz-bank.ts quizBankChoices 同邏輯（選項集合，順序不影響盤查）。
function choices(lesson, item) {
  const options = [...(item.options ?? [])];
  if (options.length) return options;
  const pool = lesson.chars.map((c) => c.char).filter((c) => c !== item.answer);
  const picked = [];
  let seed = [...item.id].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) >>> 0, 7);
  while (picked.length < 3 && pool.length) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    picked.push(pool.splice(seed % pool.length, 1)[0]);
  }
  return [item.answer, ...picked];
}
const isZhuyin = (s) => /^[ㄅ-ㄩˊˇˋ˙\s]+$/u.test(s);

const rows = [];
const stat = {};
for (const kind of ['單字', '詞', '句', '注音']) stat[kind] = { total: 0, found: 0, missing: 0, missingUnique: new Set() };
let lessons = 0, items = 0;
for (const name of readdirSync(join(root, 'public/content')).sort()) {
  if (!name.endsWith('.json')) continue;
  const lesson = JSON.parse(readFileSync(join(root, 'public/content', name), 'utf8'));
  if (!lesson?.id || !Array.isArray(lesson.quizBank) || !lesson.quizBank.length) continue;
  lessons++;
  const lessonIndex = indexFiles(lesson.id);
  const has = (key) => recordingTexts(key).some((k) =>
    Object.prototype.hasOwnProperty.call(lessonIndex, k) || Object.prototype.hasOwnProperty.call(common, k));
  for (const item of lesson.quizBank) {
    items++;
    for (const choice of choices(lesson, item)) {
      const kind = isZhuyin(choice) ? '注音'
        : [...choice].length === 1 ? '單字'
        : [...choice].length >= 8 ? '句' : '詞';
      let found;
      if (kind === '單字') {
        const ch = lesson.chars.find((c) => c.char === choice);
        const zhuyin = item.ruby?.find((r) => r.c === choice)?.z ?? ch?.zhuyin ?? null;
        const candidates = zhuyin
          ? [`${choice}（${zhuyin}）`, ...(ch?.say && ch.zhuyin === zhuyin ? [ch.say] : [])]
          : [];
        found = candidates.some(has);
      } else {
        found = has(choice);
      }
      stat[kind].total++;
      if (found) stat[kind].found++;
      else { stat[kind].missing++; stat[kind].missingUnique.add(choice); }
      if (!found) rows.push([lesson.id, item.id, kind, choice].join(','));
    }
  }
}
writeFileSync(join(root, 'docs/voice/board1060-quizbank-missing.csv'),
  `課,題目,類別,缺錄音選項\n${rows.join('\n')}\n`);
const sum = (f) => Object.values(stat).reduce((n, s) => n + f(s), 0);
for (const [kind, s] of Object.entries(stat)) {
  console.log(`${kind}：選項 ${s.total}＝有錄音 ${s.found}＋缺錄音 ${s.missing}（缺錄音 distinct ${s.missingUnique.size}）`);
}
console.log(`QuizBank 缺音對帳：${lessons} 課/${items} 題，選項 ${sum((s) => s.total)}＝有錄音 ${sum((s) => s.found)}＋缺錄音 ${sum((s) => s.missing)}，未解釋 ${sum((s) => s.total) - sum((s) => s.found) - sum((s) => s.missing)}`);

// 看板 #1013：南一四年級小測驗檢查。
// 1) 每一回至少 5 題；2) 每課生字至少一題考得到；
// 3) 同一句型（把含答案的課詞換成【詞】）出現在 3 課以上不過；
// 4) 句尾 9 個字一樣、出現在 3 課以上不過；
// 5) 多答案：把答案換成其他選項後若組成該課已知詞彙，不過。
// 用法：node scripts/check-nani-g4-quiz.mjs（讀 public/content/nani-g4-*.json）
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export function targetWord(lesson, item) {
  const c = (lesson.chars ?? []).find((x) => x.char === item.answer);
  const cand = c ? [c.mainWord?.[0], ...(c.moreWords ?? []).map((w) => w[0]),
    ...(c.textbookWords ?? []), ...(c.words ?? []).map((w) => w.w)].filter(Boolean) : [];
  let best = null;
  for (const w of cand) {
    let s = item.sentence.indexOf(w);
    while (s !== -1) {
      if (s <= item.blank && item.blank < s + w.length && (!best || w.length > best.word.length)) {
        best = { word: w, start: s };
      }
      s = item.sentence.indexOf(w, s + 1);
    }
  }
  return best ?? { word: item.answer, start: item.blank };
}

export function checkNaniG4Quiz(lessons) {
  const errors = [];
  const patterns = new Map(); // key -> Set(lessonId)
  const tails = new Map();
  const add = (map, key, id) => map.set(key, (map.get(key) ?? new Set()).add(id));
  for (const lesson of lessons) {
    const known = new Set();
    for (const c of lesson.chars ?? []) {
      for (const w of c.words ?? []) known.add(w.w);
      for (const w of c.textbookWords ?? []) known.add(w);
      if (c.mainWord?.[0]) known.add(c.mainWord[0]);
    }
    const answers = new Set();
    (lesson.quizzes ?? []).forEach((quiz, gi) => {
      if ((quiz.items ?? []).length < 5) {
        errors.push(`${lesson.id} 第 ${gi + 1} 回只有 ${quiz.items?.length ?? 0} 題（<5）`);
      }
      for (const item of quiz.items ?? []) {
        answers.add(item.answer);
        const { word, start } = targetWord(lesson, item);
        const key = `${item.sentence.slice(0, start)}【詞】${item.sentence.slice(start + word.length)}`;
        if (key !== '【詞】') add(patterns, key, lesson.id);
        if ([...item.sentence].length >= 9) add(tails, [...item.sentence].slice(-9).join(''), lesson.id);
        const pos = word.indexOf(item.answer);
        for (const opt of item.options ?? []) {
          if (opt === item.answer) continue;
          const sub = word.slice(0, pos) + opt + word.slice(pos + 1);
          if (known.has(sub)) {
            errors.push(`${lesson.id} 多答案：「${item.sentence}」答案 ${item.answer} 換 ${opt} 組成已知詞「${sub}」`);
          }
        }
      }
    });
    for (const c of lesson.chars ?? []) {
      if (!answers.has(c.char)) errors.push(`${lesson.id} 生字「${c.char}」考不到`);
    }
  }
  for (const [key, ids] of patterns) {
    if (ids.size >= 3) errors.push(`同一句型出現在 ${ids.size} 課：${key}（${[...ids].join(',')}）`);
  }
  for (const [tail, ids] of tails) {
    if (ids.size >= 3) errors.push(`句尾 9 字一樣出現在 ${ids.size} 課：「${tail}」（${[...ids].join(',')}）`);
  }
  return errors;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const dir = join(root, 'public/content');
  const lessons = readdirSync(dir)
    .filter((f) => /^nani-g4-[ab]-l\d+\.json$/.test(f)).sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
  const total = lessons.reduce((n, l) => n + l.quizzes.reduce((m, q) => m + q.items.length, 0), 0);
  const errors = checkNaniG4Quiz(lessons);
  console.log(`check-nani-g4-quiz：${lessons.length} 課、${total} 題`);
  if (errors.length) {
    console.error(`失敗 ${errors.length} 項：`);
    for (const e of errors.slice(0, 50)) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log('check-nani-g4-quiz 通過（每回≥5、生字全考得到、句型/句尾9字無3課重複、無多答案）');
}

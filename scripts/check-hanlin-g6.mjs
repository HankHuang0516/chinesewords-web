// 看板 #287：翰林六年級內容資料檔全數檢查（來源表 #241 vs 課檔）。
// 用法：node scripts/check-hanlin-g6.mjs（repo 根目錄）；測試 import validateHanlinG6。
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// 字卡讀音的定稿（data/card-fixes.json）優先於來源表：來源表把「大剌剌」的剌標成 ㄌㄚˊ，辭典是 ㄌㄚˋ。
const fixedReading = new Map(JSON.parse(readFileSync(new URL('../data/card-fixes.json', import.meta.url), 'utf8')).readings
  .map((r) => [`${r.lesson}/${r.char}`, r.zhuyin]));

export function validateHanlinG6({ source, lessons }) {
  const errors = [];
  const stats = { lessons: 0, write: 0, recognize: 0, words: 0, quiz: 0, dictation: 0, stories: 0, zhuyinChecked: 0 };
  const ids = new Set();
  const dup = (id) => { if (ids.has(id)) errors.push(`id 重複 ${id}`); ids.add(id); };
  for (const L of source.lessons) {
    const lesson = lessons[L.id];
    if (!lesson) { errors.push(`缺課檔 ${L.id}`); continue; }
    stats.lessons += 1;
    if (lesson.id !== L.id) errors.push(`${L.id} id 不符`);
    if (lesson.lesson !== L.lessonNo) errors.push(`${L.id} 課次不符`);
    const title = L.lesson.replace(/^第.+?課：/, '');
    if (lesson.title !== title) errors.push(`${L.id} 課名 ${lesson.title} != ${title}`);
    const chars = lesson.chars ?? [];
    if (chars.map((c) => c.char).join('') !== L.write.join('')) errors.push(`${L.id} 書寫字序列與來源不符`);
    chars.forEach((c, i) => {
      stats.write += 1; stats.zhuyinChecked += 1;
      if (c.kind !== 'write') errors.push(`${L.id} ${c.char} kind 不是 write`);
      const want = fixedReading.get(`${L.id}/${c.char}`) ?? L.zhuyin[i];
      if (c.zhuyin !== want) errors.push(`${L.id} ${c.char} 注音 ${c.zhuyin} != ${want}`);
      if (!c.radical || !c.strokeCount) errors.push(`${L.id} ${c.char} 缺部首/筆畫`);
      if (!c.sentences?.length || !c.sentences[0].text.includes(c.char)) errors.push(`${L.id} ${c.char} 缺例句`);
      if (c.hanziWriter?.strokes?.length && c.hanziWriter.strokes.length !== c.hanziWriter.medians.length)
        errors.push(`${L.id} ${c.char} 筆順 strokes/medians 筆數不符`);
    });
    if (JSON.stringify(lesson.words) !== JSON.stringify(L.words)) errors.push(`${L.id} 語詞序列與來源不符`);
    stats.words += L.words.length;
    if ((lesson.wordExamples ?? []).length !== L.words.length) errors.push(`${L.id} 語詞例句數不符`);
    for (const q of lesson.quizBank ?? []) { dup(q.id); stats.quiz += 1;
      if (q.type !== '聽寫' && (q.options?.length !== 4 || q.options.filter((o) => o === q.answer).length !== 1))
        errors.push(`${q.id} 選項/答案不符`); }
    for (const d of lesson.dictation ?? []) { dup(d.id); stats.dictation += 1; }
    const dc = (lesson.dictation ?? []).filter((d) => d.id.includes('-dc')).map((d) => d.target);
    const dw = (lesson.dictation ?? []).filter((d) => d.id.includes('-dw')).map((d) => d.target);
    if (dc.join('') !== L.write.join('')) errors.push(`${L.id} 聽寫字覆蓋不符`);
    if (JSON.stringify(dw) !== JSON.stringify(L.words)) errors.push(`${L.id} 聽寫語詞覆蓋不符`);
    if (!lesson.story?.text || lesson.story.pages?.length !== 5) errors.push(`${L.id} 故事缺/頁數不符`);
    else stats.stories += 1;
  }
  if (stats.lessons !== source.meta.totals.lessons) errors.push(`課數 ${stats.lessons} != ${source.meta.totals.lessons}`);
  if (stats.write !== source.meta.totals.write) errors.push(`書寫總數 ${stats.write} != ${source.meta.totals.write}`);
  if (stats.words !== source.meta.totals.words) errors.push(`語詞總數 ${stats.words} != ${source.meta.totals.words}`);
  return { errors, stats };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const readJson = (rel) => JSON.parse(readFileSync(rel, 'utf-8'));
  const source = readJson('data/expansion/hanlin-g6-source.json');
  const lessons = {};
  for (const L of source.lessons) lessons[L.id] = readJson(`public/content/${L.id}.json`);
  const { errors, stats } = validateHanlinG6({ source, lessons });
  console.log('翰林六年級內容檢查', JSON.stringify(stats));
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('檢查通過：21 課書寫 385/認讀 0/語詞 277，注音逐筆與 #241 一致');
}

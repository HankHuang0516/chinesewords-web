// 看板 #219 翰林5整合：index.json 加翰林24課 + books.json hanlin-g5-a/b 登錄。
// icon 選法：同學期不重複；避開南一5課名直覺圖示（📓幸福筆記本🦚孔雀🌊特別的海🦀螃蟹
// 🏰魔法建築🍜家鄉味💡照亮🎁耶誕禮物📜漫遊詩情／⏳穿越時空🎶音樂飛翔☀️陽光🪨石頭
// 👵阿嬤🎩魔術師🧳旅行🤡紅鼻子醫生🦁動物園🛡️護衛軍🔺金字塔），南一5未來補 icon 不撞。
import { readFileSync, writeFileSync } from 'node:fs';
const icons = {
  a: ['💞','🪈','⚔️','🎲','🦸','⚽','🌄','🍐','🪟','👁️','👂','👗'],
  b: ['🗼','🚞','🧭','🎙️','🦒','🍰','🍃','📦','🧣','🔎','🏹','❔'],
};
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const write = (p, j) => writeFileSync(p, JSON.stringify(j, null, 1) + '\n');

const index = read('public/content/index.json');
const g5 = index.grades.find((g) => g.grade === 5);
for (const [ti, sem] of ['a', 'b'].entries()) {
  const term = g5.terms[ti];
  term.lessons = term.lessons.filter((l) => l.publisher !== 'hanlin');
  for (let i = 1; i <= 12; i++) {
    const id = `hanlin-g5-${sem}-l${String(i).padStart(2, '0')}`;
    const lesson = read(`public/content/${id}.json`);
    term.lessons.push({
      id, term: lesson.term, lesson: lesson.lesson, title: lesson.title,
      chars: lesson.chars.map((c) => c.char).join(''),
      ready: true, theme: lesson.theme, icon: icons[sem][i - 1],
      file: `content/${id}.json`, publisher: 'hanlin',
    });
  }
}
g5.open = true; g5.lessonCount = 48; g5.charCount = 868;
write('public/content/index.json', index);

const books = read('data/expansion/books.json');
const src = read('data/expansion/hanlin-g5-source.json');
for (const sem of ['a', 'b']) {
  const book = books.books.find((b) => b.bookId === `hanlin-g5-${sem}`);
  const lessons = src.lessons.filter((l) => l.semester === sem);
  const year = sem === 'a' ? '115' : '114';
  Object.assign(book, {
    status: 'live', legacyId: null, lessonCount: 12,
    charCount: sem === 'a' ? 222 : 218,
    expectedLessonIds: lessons.map((l) => l.id),
    source: {
      status: 'verified', schoolYear: year,
      edition: `教育部審定本（翰林國小國語五年級${sem === 'a' ? '上學期第九冊' : '下學期第十冊'}）；版次/刷次未查`,
      url: lessons[0].sourceUrl,
      bibliography: `教育部教育百科「生字詞彙表」${year}學年度逐課清單（每課 URL 見 data/expansion/hanlin-g5-source.json）；看板 #239 來源對照表已結案（含 muse-17 退回修正）；交叉核對 leyleyaiink/kids-chinese commit 6170761f5436e32456e661fe51ab212b3a8f01a2（課名/生字/分類差異0，注音差異1筆B8哏照教育部辭典補ㄍㄣˊ）`,
      capturedAt: src.meta.capturedAt,
      gaps: ['版次/刷次未查證', ...(sem === 'b' ? ['115_2 教育百科查證時未上架，以114學年度版為準，115_2上架後須重核'] : []),
        '圖片/語音資產 manifest 已登錄、圖檔與 mp3 生成中（placeholder/Web Speech fallback）'],
    },
  });
}
write('data/expansion/books.json', books);
console.log('index g5', g5.open, g5.lessonCount, g5.charCount,
  g5.terms.map((t) => t.lessons.length).join('/'));
console.log('books hanlin-g5-a/b live 12/12 222/218');

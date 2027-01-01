// 看板卡 1571 第 4 點：public/content/index.json 不存 git、不由各冊 PR 提交，
// 由每冊自己的 data/content-index.d/<冊名>.json 產生（gen-derived 呼叫）。
// 每冊檔只寫該冊的課：id/file/icon/ready（ready 在每冊自己的檔），
// theme 與課檔不同時才寫 theme；title/chars/lesson/term 照課檔算，對不上就報錯。
// 新增一冊：加一個 data/content-index.d/<publisher>-g<年級>-<a|b>.json，
// group 是該年級 terms 的組序、order 是組內出版社順序（照現行 index 排法）。
// 舊的 tools/build_*.py 若還寫 public/content/index.json，產出會被產生器蓋掉，
// 要改寫自己的 data/content-index.d/<冊名>.json 再跑 npm run gen:derived。
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PUBLISHER_OF = { 康軒: 'kangxuan', 南一: 'nani', 翰林: 'hanlin' };
const VERSIONS = [
  { id: 'k', name: '康軒版', open: true },
  { id: 'n', name: '南一版', open: true },
  { id: 'h', name: '翰林版', open: true },
];

export function buildContentIndex(root = '.') {
  const dir = join(root, 'data/content-index.d');
  const volumes = readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ file: `data/content-index.d/${f}`, ...JSON.parse(readFileSync(join(dir, f), 'utf8')) }));
  const seen = new Map();
  const grades = new Map();
  for (const v of volumes) {
    if (!grades.has(v.grade)) grades.set(v.grade, new Map());
    const groups = grades.get(v.grade);
    if (!groups.has(v.group)) groups.set(v.group, { term: v.term, parts: [] });
    const group = groups.get(v.group);
    if (group.term !== v.term) throw new Error(`content-index ${v.file}：group ${v.group} 學期 ${v.term} 與同組 ${group.term} 不符`);
    const lessons = v.lessons.map((e) => {
      if (seen.has(e.id)) throw new Error(`content-index 課 ${e.id} 重複：${seen.get(e.id)} 與 ${v.file}`);
      seen.set(e.id, v.file);
      const lesson = JSON.parse(readFileSync(join(root, 'public', e.file), 'utf8'));
      const bad = [];
      if (lesson.id !== e.id) bad.push(`id ${lesson.id}`);
      if (lesson.grade !== v.grade) bad.push(`grade ${lesson.grade}`);
      if (lesson.term !== v.term) bad.push(`term ${lesson.term}`);
      if (PUBLISHER_OF[lesson.version] !== v.publisher) bad.push(`version ${lesson.version}`);
      if (bad.length) throw new Error(`content-index ${v.file} 課 ${e.id} 與課檔 ${e.file} 不符：${bad.join('、')}`);
      return {
        id: e.id, term: lesson.term, lesson: lesson.lesson, title: lesson.title,
        chars: lesson.chars.map((c) => c.char).join(''),
        ready: e.ready, theme: e.theme ?? lesson.theme, icon: e.icon,
        file: e.file, publisher: v.publisher,
      };
    });
    group.parts.push({ order: v.order, lessons });
  }
  return {
    versions: VERSIONS,
    grades: [...grades.entries()].sort(([a], [b]) => a - b).map(([grade, groups]) => {
      const terms = [...groups.entries()].sort(([a], [b]) => a - b).map(([, g]) => ({
        term: g.term,
        lessons: g.parts.sort((a, b) => a.order - b.order).flatMap((p) => p.lessons),
      }));
      const lessons = terms.flatMap((t) => t.lessons);
      return {
        grade, open: true,
        lessonCount: lessons.length,
        charCount: lessons.reduce((n, l) => n + l.chars.length, 0),
        terms,
      };
    }),
  };
}

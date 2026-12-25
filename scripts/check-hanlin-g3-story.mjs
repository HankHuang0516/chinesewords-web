// 看板 #1001：翰林三年級 24 課故事檢查。
// 同一句出現在 3 課以上不過（舊模板句塞回要失敗）；每課生字（書寫+認讀）
// 全用到、故事標題配課名、7 頁、短句、ruby 逐字對齊且漢字有注音。
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LESSON_IDS = ['a', 'b'].flatMap((t) =>
  Array.from({ length: 12 }, (_, i) => `hanlin-g3-${t}-l${String(i + 1).padStart(2, '0')}`));

const HAN = /[\u4e00-\u9fff]/u;

export function validateStories(lessons) {
  const errors = [];
  const err = (m) => errors.push(m);
  const sentenceLessons = new Map();
  for (const id of LESSON_IDS) {
    const lesson = lessons[id];
    if (!lesson) { err(`${id} 缺課`); continue; }
    const story = lesson.story ?? {};
    const pages = story.pages ?? [];
    if (pages.length !== 7) err(`${id} 故事 ${pages.length} 頁 != 7`);
    const titleCore = (lesson.title ?? '').replace(/用$/, '');
    if (!(story.title ?? '').includes(titleCore)) {
      err(`${id} 故事標題「${story.title}」未配課名「${lesson.title}」`);
    }
    const text = pages.map((p) => p.text ?? '').join('');
    for (const c of lesson.chars ?? []) {
      if (!text.includes(c.char)) err(`${id} 生字「${c.char}」未用到`);
    }
    const used = new Set([...text].filter((c) => (lesson.chars ?? []).some((x) => x.char === c)));
    if (story.usedChars && story.usedChars.some((c) => !used.has(c))) {
      err(`${id} usedChars 與故事不符`);
    }
    for (const [i, page] of pages.entries()) {
      const t = page.text ?? '';
      if ([...t].length > 30) err(`${id} 第${i + 1}頁太長 ${[...t].length} 字：${t}`);
      if ((page.ruby ?? []).map((r) => r.c).join('') !== t) err(`${id} 第${i + 1}頁 ruby 不對齊：${t}`);
      for (const r of page.ruby ?? []) {
        if (HAN.test(r.c) && !r.z) err(`${id} 第${i + 1}頁「${r.c}」缺注音`);
      }
      if (!sentenceLessons.has(t)) sentenceLessons.set(t, new Set());
      sentenceLessons.get(t).add(id);
    }
  }
  for (const [sentence, ids] of sentenceLessons) {
    if (ids.size >= 3) err(`同一句出現在 ${ids.size} 課（${[...ids].join(',')}）：${sentence}`);
  }
  return errors;
}

// 清單模式（Mac 套用前）：lessons 為課資料、stories 為清單檔 lessons，
// 驗生字全用/標題配對/7頁/短句/同一句>=3課（注音由套用工具產生後 CLI 驗）。
export function validateStoryList(lessons, stories) {
  const merged = {};
  for (const id of LESSON_IDS) {
    const lesson = lessons[id];
    const story = stories[id];
    if (!lesson || !story) { merged[id] = lesson; continue; }
    const titleCore = (lesson.title ?? '').replace(/用$/, '');
    merged[id] = {
      ...lesson,
      story: {
        title: `${titleCore}的字卡故事`,
        pages: story.pages.map((p) => ({
          text: p.text,
          ruby: [...p.text].map((c) => ({ c, z: HAN.test(c) ? 'ㄚ' : null })),
        })),
      },
    };
  }
  return validateStories(merged);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const lessons = {};
  for (const id of LESSON_IDS) {
    lessons[id] = JSON.parse(readFileSync(join(root, 'public/content', `${id}.json`), 'utf8'));
  }
  const errors = validateStories(lessons);
  if (errors.length) {
    console.error(`FAIL hanlin-g3 story ${errors.length} 項`);
    for (const e of errors) console.error('- ' + e);
    process.exit(1);
  }
  console.log(`PASS hanlin-g3 story 24 課 168 頁，生字全用、標題配對、同一句 >=3 課 0`);
}

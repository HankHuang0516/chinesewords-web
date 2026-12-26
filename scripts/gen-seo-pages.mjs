// 看板 #385：一到六年級三個版本的逐課 SEO 靜態頁產生器。
// 來源只用課程資料（public/content）的課名、生字、注音、詞語，不抄教材課文、不放例句。
// 用法：node scripts/gen-seo-pages.mjs [--root <dir>] [--date YYYY-MM-DD]
// 內容沒變的頁保留原本的 lastmod，不會每次重跑都說「今天更新」。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const root = arg('--root', process.cwd());
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());
const date = arg('--date', today);
export const SITE = 'https://eclawbot.com/AiHankApps/chinesewords/';
// 圖放在 EClaw 的 AiHankApps/og/：部署不會動，網址不跟版本變。換圖要換檔名（圖片快取 7 天）
const OG = 'https://eclawbot.com/AiHankApps/og/';
const SHARE_IMAGE = `${OG}chinesewords-20261226.jpg`;
const PLAY_IMAGE = `${OG}chinesewords-play-20261226.jpg`;
// 版本、年級、課次的說法跟 App 一樣（Parent.tsx、Home.tsx 的 GRADE_NAMES 和「首課」）
const PUBLISHER = { kangxuan: '康軒版', nani: '南一版', hanlin: '翰林版' };
const GRADE_NAMES = ['一', '二', '三', '四', '五', '六'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function readyLessons(index) {
  return index.grades.flatMap((grade) => grade.terms.flatMap((term) => term.lessons
    .filter((lesson) => lesson.ready)
    .map((lesson) => ({ ...lesson, term: term.term, grade: grade.grade }))));
}

const publisherId = (lesson) => lesson.publisher ?? 'kangxuan';
const bookName = (lesson) => `${PUBLISHER[publisherId(lesson)]}${GRADE_NAMES[lesson.grade - 1]}年級${lesson.term}學期`;
const lessonName = (lesson) => (lesson.lesson === 0 ? '首課' : `第 ${lesson.lesson} 課`);
// 輕聲的點放在最前面，瀏覽器會在點後面換行，所以包起來不讓它斷
const zhuyin = (word) => word.ruby.map((r) => (r.z.startsWith('˙') ? `<span class="zy">${esc(r.z)}</span>` : esc(r.z))).join(' ');

/** 同一個版本裡的上一課、下一課（跨學期、跨年級接著走）。 */
export function neighbours(lessons, lesson) {
  const order = (l) => l.grade * 1000 + (l.term === '下' ? 500 : 0) + l.lesson;
  const same = lessons.filter((l) => publisherId(l) === publisherId(lesson)).sort((a, b) => order(a) - order(b));
  const i = same.findIndex((l) => l.id === lesson.id);
  return { prev: same[i - 1], next: same[i + 1] };
}

export function seoPage(lesson, data, { stars, prev, next }) {
  const book = bookName(lesson);
  const chars = [...lesson.chars];
  const title = `${book}「${lesson.title}」生字練習｜國小認字寫字`;
  const some = chars.length > 8 ? `${chars.slice(0, 8).join('、')}等 ${chars.length} 個字` : chars.join('、');
  // 免費和鎖課的條件寫在同一句：規則在 src/support/lesson-access.ts，星數從那裡讀，不寫金額
  const desc = `${book}${lessonName(lesson)}「${lesson.title}」生字：${some}的注音、詞語和筆順練習。免費開始玩，集滿 ${stars} 顆星後，沒學過的課要加入才能玩。`;
  const canonical = `${SITE}seo/${lesson.id}.html`;
  const appUrl = `${SITE}#/lesson/${lesson.id}`;
  const ld = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'LearningResource', name: title,
    url: canonical, description: desc, inLanguage: 'zh-Hant-TW',
    educationalLevel: `${GRADE_NAMES[lesson.grade - 1]}年級`, learningResourceType: '認字練習', image: SHARE_IMAGE,
  }).replace(/</g, '\\u003c');
  const rows = data.chars.map((c) => `<tr><th scope="row">${esc(c.char)}</th><td class="zy">${esc(c.zhuyin)}</td><td>${c.words.map((w, i) => `<span class="w">${esc(w.w)}<small>（${zhuyin(w)}）</small>${i < c.words.length - 1 ? '、' : ''}</span>`).join('')}</td></tr>`).join('\n');
  const link = (label, l) => (l ? `<a href="${SITE}seo/${l.id}.html">${label}：${esc(bookName(l))}${lessonName(l)}「${esc(l.title)}」</a>` : '');
  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${canonical}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="國小認字寫字" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${canonical}" />
<meta property="og:locale" content="zh_TW" />
<meta property="og:image" content="${SHARE_IMAGE}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="國小認字寫字的遊戲畫面：課程地圖、看筆順寫字、拖字卡拼詞" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="${SHARE_IMAGE}" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<script type="application/ld+json">${ld}</script>
<style>body{font-family:system-ui,"Noto Sans TC",sans-serif;margin:0;background:#fff7e0;color:#333}main{max-width:720px;margin:auto;padding:24px 20px 48px;line-height:1.8}h1{font-size:30px;line-height:1.4}h2{font-size:22px;margin:32px 0 8px}.chars{font-size:26px}.play{display:block;width:100%;max-width:560px;height:auto;border-radius:16px}a.btn{display:inline-flex;align-items:center;min-height:56px;padding:0 28px;border-radius:28px;background:#ff8a3d;color:#fff;font-size:20px;font-weight:700;text-decoration:none}table{width:100%;border-collapse:collapse;background:#fff;border-radius:16px;overflow:hidden}th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #f3e3b8;vertical-align:middle}tr:last-child>*{border-bottom:0}thead th{font-size:16px;background:#ffedb8}tbody th{font-size:30px;line-height:1.3;font-weight:700}.zy,thead th{white-space:nowrap}.w{display:inline-block;word-break:keep-all}.w small{color:#666;font-size:14px}nav{margin-top:16px}nav a{display:block;padding:10px 0;color:#8a4b00}</style>
</head>
<body>
<main>
<p>國小認字寫字・${esc(book)}</p>
<h1>${lessonName(lesson)}「${esc(lesson.title)}」生字練習</h1>
<p>這一課練習的生字有 ${chars.length} 個：</p>
<p class="chars">${esc(chars.join('、'))}</p>
<p><img class="play" src="${PLAY_IMAGE}" alt="遊戲畫面：看「拍」的筆順照著寫，再把字卡拖進格子拼成詞" width="960" height="504" /></p>
<p><a class="btn" href="${appUrl}">開始玩這一課</a></p>
<p>小朋友可以自己看每個字的筆順、照著寫、拼詞拼句，再玩小測驗和故事書。進度只存在這台裝置，沒有廣告。</p>
<p>可以免費開始玩。小測驗一共集滿 ${stars} 顆星後，沒學過的課要加入才能玩，已經學過字的課都可以繼續玩。</p>
<h2>生字的注音和詞語</h2>
<table>
<thead><tr><th scope="col">生字</th><th scope="col">注音</th><th scope="col">詞語</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
<nav aria-label="其他課">
${[link('上一課', prev), link('下一課', next)].filter(Boolean).join('\n')}
<a href="${SITE}">回國小認字寫字首頁</a>
</nav>
</main>
</body>
</html>
`;
}

/** entries：[{ loc, lastmod }]，第一筆是首頁。 */
export function sitemapXml(entries) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(({ loc, lastmod }) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${loc === SITE ? '0.8' : '0.6'}</priority>\n  </url>`).join('\n')}
</urlset>
`;
}

export function robotsTxt() {
  return `User-agent: *\nAllow: /AiHankApps/chinesewords/\nSitemap: ${SITE}sitemap.xml\n`;
}

if (process.argv[1] && process.argv[1].endsWith('gen-seo-pages.mjs')) {
  const index = JSON.parse(readFileSync(join(root, 'public/content/index.json'), 'utf8'));
  const stars = readFileSync(join(root, 'src/support/lesson-access.ts'), 'utf8').match(/SUPPORT_STAR_THRESHOLD = (\d+)/)[1];
  const lessons = readyLessons(index);
  const smPath = join(root, 'public/sitemap.xml');
  const old = new Map([...(existsSync(smPath) ? readFileSync(smPath, 'utf8') : '').matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)</g)].map((m) => [m[1], m[2]]));
  mkdirSync(join(root, 'public/seo'), { recursive: true });
  let changed = 0;
  const entries = lessons.map((lesson) => {
    const data = JSON.parse(readFileSync(join(root, 'public', lesson.file), 'utf8'));
    const page = seoPage(lesson, data, { stars, ...neighbours(lessons, lesson) });
    const path = join(root, 'public/seo', `${lesson.id}.html`);
    const loc = `${SITE}seo/${lesson.id}.html`;
    if (existsSync(path) && readFileSync(path, 'utf8') === page) return { loc, lastmod: old.get(loc) ?? date };
    writeFileSync(path, page);
    changed += 1;
    return { loc, lastmod: date };
  });
  // 首頁每次部署都會動，跟最新的一課同一天就好
  const newest = entries.map((e) => e.lastmod).concat(old.get(SITE) ?? date).sort().at(-1);
  writeFileSync(smPath, sitemapXml([{ loc: SITE, lastmod: newest }, ...entries]));
  writeFileSync(join(root, 'public/robots.txt'), robotsTxt());
  console.log(`SEO pages: ${lessons.length} lessons (changed ${changed}), sitemap urls=${lessons.length + 1}`);
}

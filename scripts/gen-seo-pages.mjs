// 看板 #385：一年級三出版社逐課 SEO 靜態頁產生器。
// 來源只用 public/content/index.json 的課名/生字/主題，不抄教材課文。
// 用法：node scripts/gen-seo-pages.mjs [--root <dir>] [--date YYYY-MM-DD]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const root = arg('--root', process.cwd());
const date = arg('--date', new Date().toISOString().slice(0, 10));
export const SITE = 'https://eclawbot.com/AiHankApps/chinesewords/';
const PUBLISHER = { kangxuan: '康軒版', nani: '南一版', hanlin: '翰林版' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function grade1Lessons(index) {
  const grade = index.grades.find((g) => g.grade === 1);
  if (!grade) return [];
  return grade.terms.flatMap((term) => term.lessons
    .filter((lesson) => lesson.ready)
    .map((lesson) => ({ ...lesson, term: term.term })));
}

export function seoPage(lesson) {
  const publisher = PUBLISHER[lesson.publisher ?? 'kangxuan'] ?? '一年級';
  const title = `${publisher}一年級${lesson.term}學期「${lesson.title}」認字練習｜國小認字寫字`;
  const desc = `一年級${publisher}${lesson.term}學期第${lesson.lesson}課「${lesson.title}」：練習生字${lesson.chars}，看筆順、照著寫、拼詞拼句與小測驗，免費線上玩。`;
  const canonical = `${SITE}seo/${lesson.id}.html`;
  const appUrl = `${SITE}#/lesson/${lesson.id}`;
  const ld = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'LearningResource', name: title,
    url: canonical, description: desc, inLanguage: 'zh-Hant-TW',
    educationalLevel: '一年級', learningResourceType: '認字練習',
  });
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
<meta name="twitter:card" content="summary" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<script type="application/ld+json">${ld}</script>
<style>body{font-family:system-ui,"Noto Sans TC",sans-serif;margin:0;background:#fff7e0;color:#333}main{max-width:720px;margin:auto;padding:24px 20px 48px;line-height:1.8}h1{font-size:32px;line-height:1.4}.chars{font-size:28px;letter-spacing:8px}a.btn{display:inline-flex;align-items:center;min-height:56px;padding:0 28px;border-radius:28px;background:#ff8a3d;color:#fff;font-size:20px;font-weight:700;text-decoration:none}</style>
</head>
<body>
<main>
<p>國小認字寫字・${esc(publisher)}一年級${esc(lesson.term)}學期</p>
<h1>第${lesson.lesson}課「${esc(lesson.title)}」認字練習</h1>
<p>這一課練習的生字：</p>
<p class="chars">${esc(lesson.chars)}</p>
<p>小朋友可以自己看每個字的筆順、照著寫、拼詞拼句，再玩小測驗和故事書。進度只存在這台裝置，沒有廣告。</p>
<p><a class="btn" href="${appUrl}">開始玩這一課</a></p>
<p><a href="${SITE}">回國小認字寫字首頁</a></p>
</main>
</body>
</html>
`;
}

export function sitemapXml(lessons, lastmod) {
  const urls = [SITE, ...lessons.map((l) => `${SITE}seo/${l.id}.html`)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${u === SITE ? '0.8' : '0.6'}</priority>\n  </url>`).join('\n')}
</urlset>
`;
}

export function robotsTxt() {
  return `User-agent: *\nAllow: /AiHankApps/chinesewords/\nSitemap: ${SITE}sitemap.xml\n`;
}

if (process.argv[1] && process.argv[1].endsWith('gen-seo-pages.mjs')) {
  const index = JSON.parse(readFileSync(join(root, 'public/content/index.json'), 'utf8'));
  const lessons = grade1Lessons(index);
  mkdirSync(join(root, 'public/seo'), { recursive: true });
  for (const lesson of lessons) writeFileSync(join(root, 'public/seo', `${lesson.id}.html`), seoPage(lesson));
  writeFileSync(join(root, 'public/sitemap.xml'), sitemapXml(lessons, date));
  writeFileSync(join(root, 'public/robots.txt'), robotsTxt());
  console.log(`SEO pages: ${lessons.length} grade-1 lessons, sitemap urls=${lessons.length + 1}`);
}

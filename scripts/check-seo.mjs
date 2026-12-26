// SEO 部署前檢查（看板 #86）：缺 title/description/canonical/OG/Twitter/JSON-LD/lang 或 sitemap 沒收 canonical 就擋（exit 1）。
// 用法：node scripts/check-seo.mjs [--root <dir>]；cw-deploy.sh / bpmf-deploy.sh 快檢與 npm test 都應跑它。
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const argRoot = process.argv.indexOf('--root');
const root = argRoot >= 0 ? process.argv[argRoot + 1] : process.cwd();
const fail = [], warn = [];
const html = readFileSync(join(root, 'index.html'), 'utf8');
const get = (re) => (html.match(re) || [])[1]?.trim() || '';
const title = get(/<title>([^<]+)<\/title>/i);
const desc = get(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
const canonical = get(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i);
if (!title) fail.push('缺 <title>');
if (!desc) fail.push('缺 meta description');
else if (desc.length < 30 || desc.length > 160) warn.push(`description 長度 ${desc.length}，建議 30–160 字`);
if (!canonical || !canonical.startsWith('https://')) fail.push('缺 https canonical');
for (const p of ['og:title','og:description','og:type','og:url','og:locale'])
  if (!new RegExp(`property="${p}"`).test(html)) fail.push(`缺 ${p}`);
if (!/name="twitter:card"/.test(html)) fail.push('缺 twitter:card');
if (!/<html[^>]+lang="zh-Hant/.test(html)) fail.push('缺 html lang=zh-Hant*');
const ld = get(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
if (!ld) fail.push('缺 JSON-LD');
else { try { const j = JSON.parse(ld); if (j.url !== canonical) fail.push('JSON-LD url 與 canonical 不一致'); }
       catch { fail.push('JSON-LD 不是合法 JSON'); } }
const ogImage = get(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
const twImage = get(/<meta[^>]+name="twitter:image"[^>]+content="([^"]+)"/i);
// 分享圖要固定網址：放在 EClaw 的 AiHankApps/og/，部署不會動；b/<版本>/ 只留最近兩版，指過去的話分享過的連結會沒圖。換圖就換檔名（圖片快取 7 天）。
const OG_IMAGE = 'https://eclawbot.com/AiHankApps/og/chinesewords-20261226.jpg';
if (ogImage !== OG_IMAGE) fail.push(`og:image 要是 ${OG_IMAGE}：${ogImage || '沒有'}`);
if (twImage !== OG_IMAGE) fail.push(`twitter:image 要跟 og:image 同一張：${twImage || '沒有'}`);
if (!html.includes('property="og:image:width" content="1200"') || !html.includes('property="og:image:height" content="630"')) fail.push('缺 og:image:width 1200／og:image:height 630');
if (!/<noscript>[\s\S]*?<h1>/.test(html)) warn.push('缺 noscript 內容（SPA 無 JS 時搜尋引擎只看到空 root）');
const smPath = join(root, 'public/sitemap.xml');
if (!existsSync(smPath)) fail.push('缺 public/sitemap.xml');
else {
  const sm = readFileSync(smPath, 'utf8');
  if (canonical && !sm.includes(`<loc>${canonical}</loc>`)) fail.push('sitemap 未收 canonical 網址（更新頁面時要同步 sitemap）');
  const lm = (sm.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1];
  if (!lm) warn.push('sitemap 缺 lastmod');
  else if (Date.now() - Date.parse(lm) > 90 * 864e5) warn.push(`sitemap lastmod ${lm} 超過 90 天未更新`);
}
for (const w of warn) console.log('WARN', w);
if (fail.length) { for (const f of fail) console.error('FAIL', f); process.exit(1); }
console.log(`SEO check OK: title="${title}" canonical=${canonical} desc=${desc.length}字 warn=${warn.length}`);
// 看板 #385：逐課 SEO 頁與 sitemap 全數對帳（附加檢查，失敗 exit 1）。
// 12/26 巡檢：六個年級都要有頁；說法要跟 src/support/lesson-access.ts 的鎖課規則一樣；生字要分開、有注音和詞語；主畫面圖示開啟固定網址。
{
  const seoFail = [];
  try {
    const index = JSON.parse(readFileSync(join(root, 'public/content/index.json'), 'utf8'));
    const lessons = index.grades.flatMap((g) => g.terms.flatMap((t) => t.lessons.filter((l) => l.ready).map((l) => ({ ...l, grade: g.grade }))));
    const stars = (readFileSync(join(root, 'src/support/lesson-access.ts'), 'utf8').match(/SUPPORT_STAR_THRESHOLD = (\d+)/) || [])[1];
    if (!stars) seoFail.push('lesson-access.ts 找不到 SUPPORT_STAR_THRESHOLD，沒辦法核對搜尋頁的說法');
    const sm = readFileSync(join(root, 'public/sitemap.xml'), 'utf8');
    const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expected = [canonical, ...lessons.map((l) => `${canonical}seo/${l.id}.html`)];
    if (locs.length !== expected.length) seoFail.push(`sitemap 筆數 ${locs.length} != 預期 ${expected.length}`);
    for (const u of expected) if (!locs.includes(u)) seoFail.push(`sitemap 缺 ${u}`);
    for (const u of locs) if (!expected.includes(u)) seoFail.push(`sitemap 多出未對帳 ${u}`);
    const files = readdirSync(join(root, 'public/seo')).filter((f) => f.endsWith('.html'));
    for (const f of files) if (!lessons.some((l) => `${l.id}.html` === f)) seoFail.push(`多出沒有對應課程的 SEO 頁 ${f}`);
    const titles = new Map(), stale = [];
    for (const lesson of lessons) {
      const p = join(root, 'public/seo', `${lesson.id}.html`);
      if (!existsSync(p)) { seoFail.push(`缺 SEO 頁 ${lesson.id}.html`); continue; }
      const page = readFileSync(p, 'utf8');
      const url = `${canonical}seo/${lesson.id}.html`;
      if (!page.includes(`<link rel="canonical" href="${url}" />`)) seoFail.push(`${lesson.id} canonical 不符`);
      if (!page.includes(`href="${canonical}#/lesson/${lesson.id}"`)) seoFail.push(`${lesson.id} 進課連結不符`);
      const pageTitle = (page.match(/<title>([^<]+)<\/title>/) || [])[1];
      if (!pageTitle) seoFail.push(`${lesson.id} 缺 title`);
      else if (titles.has(pageTitle)) seoFail.push(`${lesson.id} 的 title 跟 ${titles.get(pageTitle)} 一樣`);
      else titles.set(pageTitle, lesson.id);
      const pageDesc = (page.match(/name="description" content="([^"]+)"/) || [])[1] || '';
      if (!pageDesc) seoFail.push(`${lesson.id} 缺 description`);
      // 鎖課規則：小測驗集滿 N 顆星後，沒學過的課要加入才能玩 → 不可以只說免費；也不寫金額
      const text = page.replace(/<style>[\s\S]*?<\/style>/, '');
      for (const bad of ['免費線上玩', '完全免費', '全部免費', '永久免費']) if (text.includes(bad)) seoFail.push(`${lesson.id} 寫了「${bad}」，但集滿 ${stars} 顆星後會鎖課`);
      if (/\d+\s*元/.test(text)) seoFail.push(`${lesson.id} 寫了金額`);
      if (/免費/.test(pageDesc) && !(pageDesc.includes(`${stars} 顆星`) && pageDesc.includes('加入'))) seoFail.push(`${lesson.id} description 說免費卻沒說 ${stars} 顆星後要加入`);
      if (!text.replace(/<head>[\s\S]*?<\/head>/, '').includes(`${stars} 顆星`)) seoFail.push(`${lesson.id} 內文沒說 ${stars} 顆星後要加入`);
      // 從 Google 進來要先看到遊戲畫面，貼到聊天室要有分享圖；寬高寫死才不會跳版
      const at = page.indexOf('<img ');
      const img = at < 0 ? '' : page.slice(at, page.indexOf('>', at));
      if (!img) seoFail.push(`${lesson.id} 沒有遊戲畫面`);
      else if (at > page.indexOf('class="btn"')) seoFail.push(`${lesson.id} 遊戲畫面要在「開始玩這一課」上面`);
      else if (!/ alt="[^"]{8,}"/.test(img) || !/ width="\d+" height="\d+"/.test(img)) seoFail.push(`${lesson.id} 遊戲畫面缺替代文字或寬高`);
      for (const need of [`property="og:image" content="${OG_IMAGE}"`, 'property="og:image:width" content="1200"', 'property="og:image:height" content="630"', `name="twitter:image" content="${OG_IMAGE}"`, 'name="twitter:card" content="summary_large_image"']) if (!page.includes(need)) seoFail.push(`${lesson.id} 缺 ${need}`);
      for (const [u] of page.matchAll(/https:[^"\s]+\.(?:jpg|png|webp)/g)) if (!u.startsWith('https://eclawbot.com/AiHankApps/og/')) seoFail.push(`${lesson.id} 的圖不在固定位置 og/：${u}`);
      const chars = [...lesson.chars];
      if (chars.length > 1 && page.includes(lesson.chars)) seoFail.push(`${lesson.id} 生字黏在一起`);
      if (!page.includes(chars.join('、'))) seoFail.push(`${lesson.id} 生字跟課程資料不同`);
      // 注音、詞語跟課程資料不同只提醒，不擋內容修正；重跑 npm run gen:seo 就會更新
      const data = JSON.parse(readFileSync(join(root, 'public', lesson.file), 'utf8'));
      const rows = [...page.matchAll(/<tr><th scope="row">([^<]+)<\/th><td class="zy">([^<]+)<\/td><td>([\s\S]*?)<\/td><\/tr>/g)];
      if (rows.length !== chars.length) seoFail.push(`${lesson.id} 生字表 ${rows.length} 列，課程有 ${chars.length} 字`);
      else if (data.chars.some((c, i) => rows[i][1] !== c.char || rows[i][2] !== c.zhuyin || c.words.some((w) => !rows[i][3].includes(w.w)))) stale.push(lesson.id);
    }
    if (stale.length) console.log(`WARN ${stale.length} 課的 SEO 頁注音或詞語跟課程資料不同，請跑 npm run gen:seo：${stale.slice(0, 5).join(' ')}`);
    const robotsPath = join(root, 'public/robots.txt');
    if (!existsSync(robotsPath)) seoFail.push('缺 public/robots.txt');
    else if (!readFileSync(robotsPath, 'utf8').includes(`Sitemap: ${canonical}sitemap.xml`)) seoFail.push('robots.txt 缺 sitemap 行');
    if (JSON.parse(ld).offers) seoFail.push('JSON-LD 標了價格 0，但集滿星星後會鎖課，不要標');
    // 加到主畫面：manifest 跟著版本放在 b/<版本>/，start_url／scope 一定要寫固定網址，不然開到舊版資料夾
    const home = new URL(canonical).pathname;
    const manifest = JSON.parse(readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8'));
    if (manifest.display !== 'standalone') seoFail.push('manifest 缺 display standalone');
    if (manifest.start_url !== home) seoFail.push(`manifest start_url 要是 ${home}`);
    if (manifest.scope !== home) seoFail.push(`manifest scope 要是 ${home}`);
    if (seoFail.length === 0) console.log(`SEO lesson pages OK: ${lessons.length} pages, sitemap ${locs.length} urls, unexplained=0`);
  } catch (e) { seoFail.push(`SEO 逐課檢查例外：${e.message}`); }
  if (seoFail.length) { for (const f of seoFail) console.error('FAIL', f); process.exit(1); }
}

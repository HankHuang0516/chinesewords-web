// SEO 部署前檢查（看板 #86）：缺 title/description/canonical/OG/Twitter/JSON-LD/lang 或 sitemap 沒收 canonical 就擋（exit 1）。
// 用法：node scripts/check-seo.mjs [--root <dir>]；cw-deploy.sh / bpmf-deploy.sh 快檢與 npm test 都應跑它。
import { readFileSync, existsSync } from 'node:fs';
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
// 看板 #198：og:image 用打包版本路徑 https://eclawbot.com%BASE_URL%og.png（展開 /AiHankApps/<app>/b/<版本>/og.png），og.png 由 vite 打包複製到 dist 最外層（vite base 底下）；無版本前綴穩定網址會被部署打包檢查擋（exit 7），寫死舊版號也擋。
const ogOk = (u) => u === 'https://eclawbot.com%BASE_URL%og.png';
if (!ogImage) fail.push('缺 og:image');
else if (!ogOk(ogImage)) fail.push(`og:image 必須是版本路徑 https://eclawbot.com%BASE_URL%og.png（打包展開版號前綴）：${ogImage}`);
if (!twImage) fail.push('缺 twitter:image');
else if (!ogOk(twImage)) fail.push(`twitter:image 必須與 og:image 相同版號圖：${twImage}`);
if (!/<noscript>[\s\S]*?<h1>/.test(html)) warn.push('缺 noscript 內容（SPA 無 JS 時搜尋引擎只看到空 root）');
const viteCfg = existsSync(join(root,'vite.config.ts')) ? readFileSync(join(root,'vite.config.ts'),'utf8') : '';
if (!viteCfg.includes('ogStablePlugin') && viteCfg.includes('/og.png') || !viteCfg.includes('public/icons/pwa-512.png')) fail.push('vite 打包未複製 public/icons/pwa-512.png 到 dist/og.png（版號 og:image 會 404）');
const smPath = join(root, 'public/sitemap.xml');
if (!existsSync(smPath)) fail.push('缺 public/sitemap.xml');
else {
  const sm = readFileSync(smPath, 'utf8');
  if (canonical && !sm.includes(`<loc>${canonical}</loc>`)) fail.push('sitemap 未收 canonical 網址（更新頁面時要同步 sitemap）');
  const lm = (sm.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1];
  if (!lm) warn.push('sitemap 缺 lastmod');
  else if (Date.now() - Date.parse(lm) > 90 * 864e5) warn.push(`sitemap lastmod ${lm} 超過 90 天未更新`);
}
// 12/26 巡檢：集滿 40 顆星後沒學過的關會鎖（src/support/lesson-access.ts），不可以標價格 0 或只說免費
if (ld && JSON.parse(ld).offers) fail.push('JSON-LD 標了價格 0，但集滿星星後會鎖關，不要標');
for (const bad of ['免費線上玩', '完全免費', '全部免費', '永久免費']) if (html.includes(bad)) fail.push(`寫了「${bad}」，但集滿星星後會鎖關`);
// 加到主畫面：manifest 跟著版本放在 b/<版本>/，start_url／scope 一定要寫固定網址，不然開到舊版資料夾
if (canonical) {
  const home = new URL(canonical).pathname;
  const manifest = JSON.parse(readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8'));
  if (manifest.display !== 'standalone') fail.push('manifest 缺 display standalone');
  if (manifest.start_url !== home) fail.push(`manifest start_url 要是 ${home}`);
  if (manifest.scope !== home) fail.push(`manifest scope 要是 ${home}`);
}
for (const w of warn) console.log('WARN', w);
if (fail.length) { for (const f of fail) console.error('FAIL', f); process.exit(1); }
console.log(`SEO check OK: title="${title}" canonical=${canonical} desc=${desc.length}字 warn=${warn.length}`);

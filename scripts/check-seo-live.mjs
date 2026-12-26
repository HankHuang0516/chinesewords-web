// 看板 #897：正式站 sitemap 逐筆 live 檢查（能失敗）。
// 用法：node scripts/check-seo-live.mjs [--base https://eclawbot.com/AiHankApps/chinesewords/]
// 抓 <base>sitemap.xml，逐筆 HEAD 每個 loc，任一非 200，或 og:image 不在固定位置 og/、打不開就 exit 1。
// 不串 npm test（需網路）；部署後與每日量測（#898）跑它，防穩定路徑 seo/ 再被部署洗掉（#385/#897 同根因）。
const i = process.argv.indexOf('--base');
const base = (i >= 0 ? process.argv[i + 1] : 'https://eclawbot.com/AiHankApps/chinesewords/').replace(/\/?$/, '/');
const head = async (u) => { for (let n = 0; n < 2; n++) { try { return (await fetch(u, { method: 'HEAD' })).status; } catch { await new Promise((r) => setTimeout(r, 1000)); } } return 0; };
const sm = await (await fetch(base + 'sitemap.xml')).text();
let locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
// --loc-base：把 loc 的穩定前綴換成指定 base（本機 fixture／版號路徑驗證用）
const li = process.argv.indexOf('--loc-base');
if (li >= 0) locs = locs.map((u) => u.replace('https://eclawbot.com/AiHankApps/chinesewords/', process.argv[li + 1].replace(/\/?$/, '/')));
const bad = [];
for (const u of locs) { const c = await head(u); if (c !== 200) bad.push(`${u} ${c}`); }
const idx = await (await fetch(base)).text();
const og = (idx.match(/property="og:image" content="([^"]+)"/) || [])[1] || '';
const ogOk = /^https:\/\/eclawbot\.com\/AiHankApps\/og\/[a-z0-9-]+\.jpg$/.test(og) && (await head(og)) === 200;
console.log(`sitemap loc=${locs.length} ok=${locs.length - bad.length} bad=${bad.length} og=${og} ogOk=${ogOk}`);
for (const b of bad) console.log('BAD', b);
if (bad.length || !ogOk) { console.error(`FAIL check-seo-live bad=${bad.length}`); process.exit(1); }
console.log('PASS check-seo-live');

// 國小認字寫字：畫面超出／被裁切稽核（Hank 12/15：「注意這個圖超出畫面的現象 要增加驗證避免」）
// 用法：node cw-audit.cjs <網址，結尾要有 /> <輸出資料夾> [--quick]
//   每個畫面、每一題小測驗（作答中／答對後／做完）在 360、390、412 寬的手機和 1024×768 平板各看一次：
//   1. 任何看得到的圖、字、按鈕超出螢幕左右邊   2. 被外層容器裁掉（overflow hidden 也算）
//   3. 整頁可以左右捲   4. 頁面不能捲、按鈕卻在螢幕下方   5. 圖沒載到（佔位框）   6. 要拖的字卡或空格有一部分在螢幕外
//   有問題的畫面會存截圖；結束碼 1＝有問題。--quick 只跑前兩課（部署前的快檢）。
const path = require('path'), fs = require('fs'), os = require('os');
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(path.dirname(fs.realpathSync(path.join(os.homedir(), '.local/share/aihankapps-report-runner/pw/package.json'))), 'node_modules/playwright')); }
const CHANNEL = process.env.AUDIT_CHANNEL === 'none' ? undefined : (process.env.AUDIT_CHANNEL || 'chrome');
const BASE = process.argv[2], OUT = process.argv[3], QUICK = process.argv.includes('--quick');
if (!BASE || !OUT) { console.error('用法：node cw-audit.cjs <網址/> <輸出資料夾> [--quick]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const VIEWPORTS = [['p360', 360, 740], ['p390', 390, 844], ['p412', 412, 915], ['ipad', 1024, 768]];

function auditInPage() {
  const vw = innerWidth, vh = innerHeight, out = [];
  const sig = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '') +
    (el.dataset && el.dataset.testid ? `[${el.dataset.testid}]` : '') + (el.dataset && el.dataset.artId ? `<${el.dataset.artId}>` : '');
  const skip = (el) => el.closest('.screen-bg, .quiz-demo, .star-burst, [data-audit-ignore], [class*="visually-hidden"], .sr-only');
  const pageScrollY = document.scrollingElement.scrollHeight > vh + 2;
  if (document.documentElement.scrollWidth > vw + 1) out.push({ kind: '整頁可左右捲', what: 'html', over: document.documentElement.scrollWidth - vw });
  // 要拖的字卡和空格一定要整個在螢幕裡（要捲才看得到就拖不了）
  for (const t of document.querySelectorAll('[data-testid="tile"], [data-testid="slot"]')) {
    const r = t.getBoundingClientRect(); if (r.width < 2) continue;
    if (r.bottom > vh + 2 || r.top < -2) out.push({ kind: '字卡或空格在螢幕外', what: sig(t) + (t.dataset.char ? `「${t.dataset.char}」` : ''), over: Math.round(Math.max(r.bottom - vh, -r.top)) });
  }
  const els = [...document.querySelectorAll('img, svg, button, a, [data-testid], p, h1, h2, h3, span, ruby, rt, label, input')];
  for (const el of els) {
    if (skip(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const leaf = el.tagName === 'IMG' || el.tagName === 'svg' || el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT' ||
      [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!leaf) continue;
    if (r.left < -2 || r.right > vw + 2) out.push({ kind: '超出螢幕左右', what: sig(el), over: Math.round(Math.max(-r.left, r.right - vw)), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
    if (!pageScrollY && (el.tagName === 'BUTTON' || el.tagName === 'A') && r.bottom > vh + 2) out.push({ kind: '按鈕在螢幕下方且不能捲', what: sig(el), over: Math.round(r.bottom - vh) });
    if (r.top < -2 && scrollY === 0) out.push({ kind: '超出螢幕上方', what: sig(el), over: Math.round(-r.top) });
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const ac = getComputedStyle(a); const ar = a.getBoundingClientRect();
      const clipX = /hidden|clip|auto|scroll/.test(ac.overflowX), clipY = /hidden|clip/.test(ac.overflowY);
      if (clipX && (r.left < ar.left - 2 || r.right > ar.right + 2)) { out.push({ kind: '被容器左右裁掉', what: sig(el) + ' ⊄ ' + sig(a), over: Math.round(Math.max(ar.left - r.left, r.right - ar.right)) }); break; }
      if (clipY && (r.top < ar.top - 2 || r.bottom > ar.bottom + 2)) { out.push({ kind: '被容器上下裁掉', what: sig(el) + ' ⊄ ' + sig(a), over: Math.round(Math.max(ar.top - r.top, r.bottom - ar.bottom)) }); break; }
    }
    if (el.tagName === 'IMG' && el.complete && el.naturalWidth === 0) out.push({ kind: '圖沒載到', what: sig(el), over: 0 });
  }
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!n.textContent.trim()) continue; const el = n.parentElement; if (!el || skip(el)) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const label = '字「' + n.textContent.trim().slice(0, 8) + '」@' + sig(el);
    if (r.left < -2 || r.right > vw + 2) out.push({ kind: '超出螢幕左右', what: label, over: Math.round(Math.max(-r.left, r.right - vw)) });
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const ac = getComputedStyle(a); const ar = a.getBoundingClientRect();
      if (/hidden|clip|auto|scroll/.test(ac.overflowX) && (r.left < ar.left - 2 || r.right > ar.right + 2)) { out.push({ kind: '被容器左右裁掉', what: label + ' ⊄ ' + sig(a), over: Math.round(Math.max(ar.left - r.left, r.right - ar.right)) }); break; }
      if (/hidden|clip/.test(ac.overflowY) && (r.top < ar.top - 2 || r.bottom > ar.bottom + 2)) { out.push({ kind: '被容器上下裁掉', what: label + ' ⊄ ' + sig(a), over: Math.round(Math.max(ar.top - r.top, r.bottom - ar.bottom)) }); break; }
    }
  }
  for (const ph of document.querySelectorAll('.art-placeholder')) if (!skip(ph)) out.push({ kind: '圖沒載到', what: sig(ph), over: 0 });
  const seen = new Set();
  return out.filter((o) => { const k = o.kind + '|' + o.what; if (seen.has(k)) return false; seen.add(k); return true; });
}

(async () => {
  const browser = await pw.chromium.launch(CHANNEL ? { channel: CHANNEL } : {});
  const findings = []; let screens = 0; const consoleErrs = new Set();
  const get = async (p) => (await (await fetch(BASE + p)).json());
  const index = await get('content/index.json');
  const lessonIds = []; JSON.stringify(index, (k, v) => { if (k === 'id' && typeof v === 'string' && /^k\d/.test(v)) lessonIds.push(v); return v; });
  const lessons = {}; for (const id of [...new Set(lessonIds)]) { try { lessons[id] = await get(`content/${id}.json`); } catch { } }
  const ids = Object.keys(lessons).slice(0, QUICK ? 2 : 999);
  for (const [vn, w, h] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: vn !== 'ipad' });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') consoleErrs.add(vn + ' ' + m.text().slice(0, 120)); });
    page.on('pageerror', (e) => consoleErrs.add(vn + ' PE ' + String(e).slice(0, 120)));
    const check = async (label) => {
      await page.waitForTimeout(250);
      const f = await page.evaluate(auditInPage); screens++;
      if (f.length) {
        const shot = `${vn}-${label.replace(/[^\w一-鿿-]+/g, '_')}.png`;
        await page.screenshot({ path: path.join(OUT, shot) });
        for (const x of f) findings.push({ vp: vn, screen: label, ...x, shot });
      }
    };
    const goto = async (hash) => { await page.goto(BASE + '#' + hash, { waitUntil: 'load' }); await page.evaluate((hh) => { if (location.hash !== '#' + hh) location.hash = hh; }, hash); await page.waitForLoadState('networkidle').catch(() => { }); await page.waitForTimeout(350); };
    const drag = async (char) => {
      const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first(), slot = page.locator('[data-testid="slot"]:not([data-filled="true"])').first();
      if (!(await tile.count()) || !(await slot.count())) return false;
      const tb = await tile.boundingBox(), sb = await slot.boundingBox(); if (!tb || !sb) return false;
      await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.mouse.down();
      await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(200); return true;
    };
    for (const hsh of ['/', '/settings', '/about', '/parent']) { await goto(hsh); await check('頁面 ' + hsh); }
    const full = vn === 'p360' || vn === 'ipad';
    for (const id of (full ? ids : ids.slice(0, 2))) {
      const L = lessons[id];
      await goto(`/lesson/${id}`); await check(`${id} 地圖`);
      const chars = L.chars.slice(0, full ? 3 : 1);
      for (const c of chars) for (const step of ['stroke', 'word', 'sentence']) { await goto(`/lesson/${id}/char/${encodeURIComponent(c.char)}/${step}`); await check(`${id} ${c.char} ${step}`); }
      if (L.story || L.stories) { await goto(`/lesson/${id}/story`); await check(`${id} 故事書`); }
      for (let qi = 0; qi < L.quizzes.length; qi++) {
        await goto(`/lesson/${id}/quiz/${qi}`);
        for (let ii = 0; ii < L.quizzes[qi].items.length; ii++) {
          const it = L.quizzes[qi].items[ii];
          await check(`${id} 測驗${qi + 1} 第${ii + 1}題 作答中`);
          let ok = await drag(it.answer);
          const nextBtn = page.locator('[data-testid="btn-next"]:not([disabled])');
          if (ok) await nextBtn.waitFor({ timeout: 1500 }).catch(() => { });
          if (ok && !(await nextBtn.count())) {
            findings.push({ vp: vn, screen: `${id} 測驗${qi + 1} 第${ii + 1}題`, kind: '拖一次沒成功', what: `把「${it.answer}」拖進空格第一次沒算答對`, over: 0 });
            await page.waitForTimeout(1500); ok = await drag(it.answer); await nextBtn.waitFor({ timeout: 1500 }).catch(() => { }); ok = ok && !!(await nextBtn.count());
          }
          if (!ok) {
            const have = await page.evaluate(() => ({ tiles: [...document.querySelectorAll('[data-testid="tile"]')].map((t) => t.dataset.char), prog: document.querySelector('[data-testid="quiz-progress"]')?.textContent, next: !!document.querySelector('[data-testid="btn-next"]'), fin: !!document.querySelector('[data-testid="quiz-finished"]') }));
            const shot = `${vn}-stuck-${id}-q${qi}-${ii}.png`; await page.screenshot({ path: path.join(OUT, shot) });
            findings.push({ vp: vn, screen: `${id} 測驗${qi + 1} 第${ii + 1}題`, kind: '走不下去', what: `要拖「${it.answer}」，畫面上是 ${JSON.stringify(have)}`, over: 0, shot }); break; }
          await check(`${id} 測驗${qi + 1} 第${ii + 1}題 答對後`);
          if (await nextBtn.count()) await nextBtn.click({ timeout: 3000 }).catch(() => { }); await page.waitForTimeout(150);
        }
        await check(`${id} 測驗${qi + 1} 做完`);
      }
    }
    await ctx.close();
  }
  await browser.close();
  const byKind = {}; for (const f of findings) byKind[f.kind] = (byKind[f.kind] || 0) + 1;
  fs.writeFileSync(path.join(OUT, 'findings.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), screens, byKind, consoleErrs: [...consoleErrs], findings }, null, 1));
  console.log(`看了 ${screens} 個畫面狀態；問題 ${findings.length} 筆`, JSON.stringify(byKind));
  const top = {}; for (const f of findings) { const k = f.kind + ' | ' + f.what; (top[k] = top[k] || { n: 0, vps: new Set(), ex: f.screen, over: 0 }); top[k].n++; top[k].vps.add(f.vp); top[k].over = Math.max(top[k].over, f.over); }
  for (const [k, v] of Object.entries(top).sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(`${v.n}× [${[...v.vps].join(',')}] 最多超出 ${v.over}px｜${k}｜例：${v.ex}`);
  if (consoleErrs.size) console.log('console 錯誤', [...consoleErrs].slice(0, 6));
  process.exit(findings.some((f) => f.kind !== '圖沒載到' && f.kind !== '拖一次沒成功') ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(3); });

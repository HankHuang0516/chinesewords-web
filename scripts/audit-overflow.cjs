// 國小認字寫字／幼稚園ㄅㄆㄇ：畫面超出／被裁切／UI 互擋覆蓋稽核（看板 #168、#204）（Hank 12/15、12/18）
// 用法：node scripts/audit-overflow.cjs <網址，結尾要有 /> <輸出資料夾> [--quick]
//   每個畫面、每一題小測驗（作答中／答對後／做完）在 360、390、412 寬的手機和 1024×768 平板各看一次：
//   1. 任何看得到的圖、字、按鈕超出螢幕左右邊   2. 被外層容器裁掉（overflow hidden 也算）
//   3. 整頁可以左右捲   4. 頁面不能捲、按鈕卻在螢幕下方   5. 圖沒載到（佔位框）
//   有問題的畫面會存截圖；結束碼 1＝有問題。--quick 只跑前兩課（部署前的快檢）。
const path = require('path'), fs = require('fs'), os = require('os');
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(path.dirname(fs.realpathSync(path.join(os.homedir(), '.local/share/aihankapps-report-runner/pw/package.json'))), 'node_modules/playwright')); }
const CHANNEL = process.env.AUDIT_CHANNEL === 'none' ? undefined : process.env.AUDIT_CHANNEL;
const BASE = process.argv[2], OUT = process.argv[3], QUICK = process.argv.includes('--quick');
const SELFTEST_BLOCKER = process.argv.includes('--selftest-blocker');
if (!BASE || !OUT) { console.error('用法：node scripts/audit-overflow.cjs <網址/> <輸出資料夾> [--quick]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
// 看板 #204：全數檢查固定 360／390／1280 三尺寸；--quick 保留舊部署快檢尺寸。
const VIEWPORTS = SELFTEST_BLOCKER ? [['p390', 390, 844]]
  : QUICK ? [['p360short', 360, 640], ['p360', 360, 740], ['p390', 390, 844], ['p412', 412, 915], ['ipad', 1024, 768]]
  : [['p360', 360, 640], ['p390', 390, 844], ['d1280', 1280, 800]];

function auditInPage() {
  const vw = innerWidth, vh = innerHeight, out = []; let checks = 0;
  const modal = document.querySelector('dialog[open], .rest-banner, .toast');
  const sig = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '') +
    (el.dataset && el.dataset.testid ? `[${el.dataset.testid}]` : '') + (el.dataset && el.dataset.artId ? `<${el.dataset.artId}>` : '');
  const skip = (el) => (modal && !modal.contains(el)) || el.closest('.screen-bg, .quiz-demo, .star-burst, [class*="visually-hidden"], .sr-only, [data-audit-ignore]');
  const pageScrollY = document.scrollingElement.scrollHeight > vh + 2;
  if (document.documentElement.scrollWidth > vw + 1) out.push({ kind: '整頁可左右捲', what: 'html', over: document.documentElement.scrollWidth - vw });
  // Check reachability separately from actual clipping during a drag task.
  if (!document.querySelector('[data-testid="btn-next"]:enabled')) {
    for (const t of document.querySelectorAll('[data-testid="tile"], [data-testid="slot"]')) {
      if (skip(t)) continue;
      const r = t.getBoundingClientRect();
      if (r.width < 2) continue;
      if (r.bottom > vh + 2 || r.top < -2) out.push({
        kind: '字卡或空格在螢幕外', what: sig(t) + (t.dataset.char ? `「${t.dataset.char}」` : ''),
        over: Math.round(Math.max(r.bottom - vh, -r.top)),
      });
    }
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
  // 看板 #204：可點元素中心被別的元素擋住（elementFromPoint 命中不是自己或子元素）。
  for (const el of document.querySelectorAll('button, a, input, [role="button"]')) {
    if (skip(el) || el.disabled || el.getAttribute('aria-hidden') === 'true') continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0 || cs.pointerEvents === 'none') continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < 0 || cx >= vw || cy < 0 || cy >= vh) continue;
    checks++;
    const hit = document.elementFromPoint(cx, cy);
    if (!hit || !(el === hit || el.contains(hit))) {
      out.push({ kind: '可點元素被擋', what: sig(el), hit: hit ? sig(hit) : null,
        label: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30) });
    }
  }
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!n.textContent.trim()) continue; const el = n.parentElement; if (!el || skip(el)) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const label = '字「' + n.textContent.trim().slice(0, 8) + '」@' + sig(el);
    if (r.left < -2 || r.right > vw + 2) out.push({ kind: '超出螢幕左右', what: label, over: Math.round(Math.max(-r.left, r.right - vw)) });
    // 看板 #204：文字中心被裝飾圖／overlay 蓋住也算擋點。
    const tcx = r.left + r.width / 2, tcy = r.top + r.height / 2;
    if (tcx >= 0 && tcx < vw && tcy >= 0 && tcy < vh) {
      checks++;
      const hit = document.elementFromPoint(tcx, tcy);
      if (!hit || !(el === hit || el.contains(hit) || hit.contains(el))) {
        out.push({ kind: '文字被蓋', what: label, hit: hit ? sig(hit) : null });
      }
    }
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const ac = getComputedStyle(a); const ar = a.getBoundingClientRect();
      if (/hidden|clip|auto|scroll/.test(ac.overflowX) && (r.left < ar.left - 2 || r.right > ar.right + 2)) { out.push({ kind: '被容器左右裁掉', what: label + ' ⊄ ' + sig(a), over: Math.round(Math.max(ar.left - r.left, r.right - ar.right)) }); break; }
      if (/hidden|clip/.test(ac.overflowY) && (r.top < ar.top - 2 || r.bottom > ar.bottom + 2)) { out.push({ kind: '被容器上下裁掉', what: label + ' ⊄ ' + sig(a), over: Math.round(Math.max(ar.top - r.top, r.bottom - ar.bottom)) }); break; }
    }
  }
  for (const ph of document.querySelectorAll('.art-placeholder')) if (!skip(ph)) out.push({ kind: '圖沒載到', what: sig(ph), over: 0 });
  const seen = new Set();
  const findings = out.filter((o) => { const k = o.kind + '|' + o.what; if (seen.has(k)) return false; seen.add(k); return true; });
  return { findings, checks };
}

(async () => {
  const browser = await pw.chromium.launch({
    ...(CHANNEL ? { channel: CHANNEL } : {}),
    ...(process.env.AUDIT_EXECUTABLE ? { executablePath: process.env.AUDIT_EXECUTABLE } : {}),
  });
  const findings = []; let screens = 0, totalChecks = 0; const consoleErrs = new Set();
  const get = async (p) => (await (await fetch(BASE + p)).json());
  const index = await get('content/index.json');
  const lessonIds = []; JSON.stringify(index, (k, v) => { if (k === 'id' && typeof v === 'string' && /^(k\d|bpmf-)/.test(v)) lessonIds.push(v); return v; });
  const lessons = {}; for (const id of [...new Set(lessonIds)]) { try { lessons[id] = await get(`content/${id}.json`); } catch { } }
  const ids = Object.keys(lessons).slice(0, QUICK ? 2 : 999);
  async function auditViewport([vn, w, h]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: vn !== 'ipad' });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      const payload = sessionStorage.getItem('overflow-audit-progress');
      if (payload === null) return;
      sessionStorage.removeItem('overflow-audit-progress');
      if (payload === 'clear') { localStorage.removeItem('chinesewords-progress'); localStorage.removeItem('bpmf-progress'); }
      else { localStorage.setItem('chinesewords-progress', payload); localStorage.setItem('bpmf-progress', payload); }
    });
    page.on('console', (m) => { if (m.type() === 'error') consoleErrs.add(vn + ' ' + m.text().slice(0, 120)); });
    page.on('pageerror', (e) => consoleErrs.add(vn + ' PE ' + String(e).slice(0, 120)));
    const check = async (label) => {
      await page.waitForTimeout(75);
      const { findings: f, checks } = await page.evaluate(auditInPage); screens++; totalChecks += checks;
      if (f.length) {
        if (process.env.AUDIT_DEBUG) console.log(vn, label, JSON.stringify(f));
        const shot = `${vn}-${screens}-${label.replace(/[^\w一-鿿-]+/g, '_')}.png`;
        await page.screenshot({ path: path.join(OUT, shot) });
        for (const x of f) findings.push({ vp: vn, screen: label, ...x, shot });
      }
    };
    const goto = async (hash) => { await page.goto(BASE + '#' + hash, { waitUntil: 'load' }); await page.evaluate((hh) => { if (location.hash !== '#' + hh) location.hash = hh; }, hash); await page.waitForLoadState('networkidle').catch(() => { }); await page.waitForTimeout(350); };
    const drag = async (char) => {
      const tile = page.getByTestId('tile').and(page.locator(`[data-char="${char}"]`)).first(), slot = page.locator('[data-testid="slot"]:not([data-filled="true"])').first();
      if (!(await tile.count()) || !(await slot.count())) return false;
      await slot.scrollIntoViewIfNeeded(); await tile.scrollIntoViewIfNeeded();
      const tb = await tile.boundingBox(), sb = await slot.boundingBox(); if (!tb || !sb) return false;
      await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.mouse.down();
      await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(200); return true;
    };
    // 看板 #168：ㄅㄆㄇ 小測驗學完符號才開啟，種已學進度解鎖（同國小版 seedLearned）。
    const seedLearned = async lesson => {
      await page.evaluate(({id, chars}) => {
        const state = JSON.parse(localStorage.getItem('chinesewords-progress') ?? '{"version":1}');
        const done = Object.fromEntries(chars.map(({char}) => [char, {
          learnedAt: '2026-12-14', lastPracticedAt: '2026-12-14', writeCount: 1, mistakes: 0,
        }]));
        sessionStorage.setItem('overflow-audit-progress', JSON.stringify({...state, chars: {...state.chars, [id]: done}}));
      }, lesson);
      await page.reload();
    };
    for (const hsh of ['/', '/settings', '/about', '/parent']) { await goto(hsh); await check('頁面 ' + hsh); }
    if (SELFTEST_BLOCKER) {
      // 看板 #204 防再犯證明：故意放一個舊擋點（固定層蓋住設定鈕中心），
      // 稽核必須抓到「可點元素被擋」；抓不到就以結束碼 2 失敗。
      await goto('/');
      await page.evaluate(() => {
        const b = document.querySelector('[data-testid="btn-settings"]');
        const r = b.getBoundingClientRect();
        const d = document.createElement('div');
        d.dataset.testid = 'selftest-blocker';
        d.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:999;background:red`;
        document.body.appendChild(d);
      });
      await check('selftest-blocker');
      await ctx.close();
      return;
    }
    // 看板 #204 overlay 狀態：首頁 toast（短按家長鈕）→ 點 toast 消失。
    await goto('/');
    const parentBtn = page.getByTestId('btn-parent');
    if (await parentBtn.count()) {
      await parentBtn.click();
      const toast = page.getByTestId('toast');
      if (await toast.waitFor({ timeout: 2000 }).then(() => true, () => false)) {
        await check('首頁 toast');
        await toast.click();
        await page.waitForTimeout(150);
        if (await toast.count()) findings.push({ vp: vn, screen: '首頁 toast', kind: '點擊消失失敗', what: 'toast 點了沒消失', over: 0 });
      }
    }
    // 關於頁 toast 同上。
    await goto('/about');
    const aboutLink = page.getByTestId('about-link').first();
    if (await aboutLink.count()) {
      await aboutLink.click();
      const toast = page.getByTestId('toast');
      if (await toast.waitFor({ timeout: 2000 }).then(() => true, () => false)) {
        await check('關於 toast');
        await toast.click();
        await page.waitForTimeout(150);
        if (await toast.count()) findings.push({ vp: vn, screen: '關於 toast', kind: '點擊消失失敗', what: 'toast 點了沒消失', over: 0 });
      }
    }
    // 家長頁清除確認框：點框外取消、不誤觸底下（hash 不變、進度未清）。
    await goto('/parent');
    const clearBtn = page.getByTestId('btn-clear-progress');
    if (await clearBtn.count()) {
      await clearBtn.scrollIntoViewIfNeeded();
      await clearBtn.click();
      await check('家長清除確認框');
      await page.mouse.click(w - 5, 5);
      await page.waitForTimeout(200);
      if (await page.getByTestId('btn-clear-confirm').count()) {
        findings.push({ vp: vn, screen: '家長清除確認框', kind: '點擊消失失敗', what: '點框外沒取消', over: 0 });
      }
    }

    // Load isolated, synthetic 40-star progress and visit the support panel.
    await page.evaluate(() => localStorage.setItem('chinesewords-progress', JSON.stringify({
      version: 1, quizStars: { 'k1-01': Array(14).fill(3) },
    })));
    await goto('/'); await page.reload();
    // 看板 #168：ㄅㄆㄇ 首頁無國小版 data-support-locked 入口時跳過家長面板段，
    // 其餘畫面檢查照跑（不放寬擋點判定）。
    const supportLocked = page.locator('[data-support-locked="true"]').first();
    if (await supportLocked.count()) {
    await supportLocked.click();
    const supportPanel = page.getByTestId('support-panel');
    await supportPanel.waitFor(); await check('四十星家長面板');
    // 看板 #204：點對話框外（backdrop）取消關閉、不誤觸底下，再點鎖住卡重開。
    await page.mouse.click(5, 5);
    await page.waitForTimeout(250);
    if (await supportPanel.count()) {
      findings.push({ vp: vn, screen: '四十星家長面板', kind: '點擊消失失敗', what: '點 backdrop 沒關閉', over: 0 });
    } else {
      await supportLocked.click();
      await supportPanel.waitFor();
    }
    // The real link is never opened: remain in the preview while checking step 2.
    await page.evaluate(() => { window.open = () => null; });
    const supportLink = page.getByTestId('support-external');
    await supportLink.hover();
    await page.mouse.down();
    await page.waitForTimeout(2050);
    await page.mouse.up();
    await supportPanel.getByRole('button', { name: '我已加入，解鎖' }).waitFor();
    await check('家長自助確認面板');
    await supportPanel.getByRole('button', { name: '還沒，先返回' }).click();
    }
    await page.evaluate(() => localStorage.removeItem('chinesewords-progress'));
    await page.reload();

    // Test the first quiz with five wrong attempts (no simulated state changes).
    const exhaustedLesson = lessons['k1-00'] ?? lessons[ids[0]];
    const firstItem = exhaustedLesson?.quizzes?.[0]?.items?.[0];
    const wrongChar = firstItem?.options.find(option => option !== firstItem.answer);
    if (!wrongChar) throw new Error('缺少可驗證零顆心的測驗');
    await seedLearned(exhaustedLesson);
    await goto(`/lesson/${exhaustedLesson.id}/quiz/0`);
    await page.locator('[data-hearts="5"]').waitFor({ timeout: 8000 });
    await page.getByTestId('slot').first().waitFor({ timeout: 8000 });
    for (let i = 0; i < 5; i += 1) {
      if (!(await drag(wrongChar))) throw new Error('零顆心的測驗未走完：' + JSON.stringify(await page.getByTestId('tile').evaluateAll(els => els.map(el => el.dataset.char))));
      await page.locator(`[data-testid="hearts"][data-hearts="${4-i}"]`).waitFor({ timeout: 4000 });
    }
    await page.getByTestId('quiz-exhausted').waitFor(); await check('零顆心面板');
    await page.getByTestId('quiz-exhausted').getByRole('button', { name: '再挑戰一次' }).click();
    await page.locator('[data-hearts="5"]').waitFor({ timeout: 4000 });

    for (const id of ids) {
      // Isolate each lesson like a separate QA case so earlier earned stars
      // do not lock later lessons. The lock itself is tested above.
      await page.evaluate(() => localStorage.removeItem('chinesewords-progress'));
      await page.reload();
      const L = lessons[id];
      await goto(`/lesson/${id}`); await check(`${id} 地圖`);
      // 看板 #204：鎖住／無故事等狀態也逐課檢查（未種已學進度時）。
      await goto(`/lesson/${id}/quiz/0`); await check(`${id} 小測驗鎖住`);
      await goto(`/lesson/${id}/picquiz/0`); await check(`${id} 圖卡鎖住`);
      if (!L.story?.pages?.length && !L.stories?.length) { await goto(`/lesson/${id}/story`); await check(`${id} 無故事書`); }
      const chars = L.chars.slice(0, QUICK ? 1 : 999);
      for (const c of chars) for (const step of ['stroke', 'word', 'sentence']) {
        await goto(`/lesson/${id}/char/${encodeURIComponent(c.char)}/${step}`);
        await check(`${id} ${c.char} ${step}`);
        const scatter = page.getByTestId('btn-scatter');
        if (step === 'sentence' && await scatter.isVisible()) {
          await scatter.click();
          await check(`${id} ${c.char} 拼句拖字卡`);
        }
      }
      // 看板 #168：ㄅㄆㄇ 課程 story 是空佔位（pages: []，地圖也不出故事站），
      // 沒有故事頁就不要硬進（進去 Storybook 讀 pages[0].text 會崩潰白屏，
      // 之後測驗畫面時好時壞＝CI flaky 紅）。有頁的課程照常檢查，不放寬擋點。
      if (L.story?.pages?.length || L.stories?.length) { await goto(`/lesson/${id}/story`); await check(`${id} 故事書`); }
      await seedLearned(L);
      for (let qi = 0; qi < L.quizzes.length; qi++) {
        await goto(`/lesson/${id}/quiz/${qi}`);
        for (let ii = 0; ii < L.quizzes[qi].items.length; ii++) {
          const it = L.quizzes[qi].items[ii];
          await check(`${id} 測驗${qi + 1} 第${ii + 1}題 作答中`);
          let ok = await drag(it.answer);
          const nextBtn = page.locator('[data-testid="btn-next"]:enabled');
          if (ok && !(await nextBtn.waitFor({ timeout: 2000 }).then(() => true, () => false))) {
            findings.push({ vp: vn, screen: `${id} 測驗${qi + 1} 第${ii + 1}題`, kind: '拖一次沒成功',
              what: `把「${it.answer}」拖進空格第一次沒算答對`, over: 0 });
            ok = await drag(it.answer) && await nextBtn.waitFor({ timeout: 2000 }).then(() => true, () => false);
          }
          if (!ok) {
            const have = await page.evaluate(() => ({ tiles: [...document.querySelectorAll('[data-testid="tile"]')].map((t) => t.dataset.char), prog: document.querySelector('[data-testid="quiz-progress"]')?.textContent, next: !!document.querySelector('[data-testid="btn-next"]'), fin: !!document.querySelector('[data-testid="quiz-finished"]') }));
            const shot = `${vn}-stuck-${id}-q${qi}-${ii}.png`; await page.screenshot({ path: path.join(OUT, shot) });
            findings.push({ vp: vn, screen: `${id} 測驗${qi + 1} 第${ii + 1}題`, kind: '走不下去', what: `要拖「${it.answer}」，畫面上是 ${JSON.stringify(have)}`, over: 0, shot }); break; }
          await check(`${id} 測驗${qi + 1} 第${ii + 1}題 答對後`);
          const nx = page.locator('[data-testid="btn-next"]'); if (await nx.count()) await nx.click(); await page.waitForTimeout(150);
        }
        await check(`${id} 測驗${qi + 1} 做完`);
      }
      // 看板 #204：圖卡複習逐組逐題（作答中／答錯／答對）全數檢查。
      for (let gi = 0; gi < (L.groups?.length ?? 0); gi++) {
        await goto(`/lesson/${id}/picquiz/${gi}`);
        for (let guard = 0; guard < 12; guard++) {
          await check(`${id} 圖卡${gi + 1} 第${guard + 1}題 作答中`);
          const nextBtn = page.getByTestId('btn-picquiz-next');
          if (!(await nextBtn.count())) break;
          const options = page.getByTestId('picquiz-option');
          const n = await options.count();
          for (let oi = 0; oi < n; oi++) {
            await options.nth(oi).click();
            await page.waitForTimeout(200);
            await check(`${id} 圖卡${gi + 1} 第${guard + 1}題 選後`);
            if (await nextBtn.isEnabled()) break;
          }
          if (!(await nextBtn.isEnabled())) {
            findings.push({ vp: vn, screen: `${id} 圖卡${gi + 1}`, kind: '走不下去', what: '圖卡選完仍不能下一題', over: 0 });
            break;
          }
          const last = (await nextBtn.textContent())?.includes('完成');
          await nextBtn.click();
          await page.waitForTimeout(250);
          if (last) break;
        }
        await check(`${id} 圖卡${gi + 1} 做完回地圖`);
      }
    }
    await ctx.close();
  }
  // 手機橫放提示（2026-12-26）：每一種頁面橫放都要蓋「請把手機轉直」，返回／Esc 關不掉、底下按不到，
  // 轉直後還在同一頁；平板和電腦不出現。順便看地圖關名在各種寬度都是一行、放得進木牌、不碰返回鈕。
  async function auditRotateAndTitles() {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
    const page = await ctx.newPage();
    const id = ids[0], first = encodeURIComponent(lessons[id].chars[0].char);
    const learned = Object.fromEntries(lessons[id].chars.map((c) => [c.char, { learnedAt: '2026-01-01T00:00:00Z', writeCount: 1, mistakes: 0, lastPracticedAt: '2026-01-01T00:00:00Z' }]));
    await page.addInitScript((p) => { localStorage.setItem('bpmf-progress', p); localStorage.setItem('bpmf-voice-note-seen', '1'); },
      JSON.stringify({ version: 1, chars: { [id]: learned }, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0 }));
    const bad = (screen, kind, what) => findings.push({ vp: 'rotate', screen, kind, what, over: 0 });
    const notice = page.getByTestId('orientation-notice');
    const open = async (hash) => { await page.goto('about:blank'); await page.goto(BASE + '#' + hash, { waitUntil: 'load' }); await page.locator('.app-shell button').first().waitFor(); };
    for (const hash of ['/', '/settings', '/about', '/parent', `/lesson/${id}`, `/lesson/${id}/char/${first}/image`, `/lesson/${id}/char/${first}/stroke`, `/lesson/${id}/picquiz/0`, `/lesson/${id}/quiz/0`]) {
      const name = '橫放 ' + decodeURIComponent(hash); screens++;
      await page.setViewportSize({ width: 390, height: 844 }); await open(hash);
      const url = page.url();
      if (await notice.count()) bad(name, '橫放提示', '直拿就出現');
      await page.setViewportSize({ width: 844, height: 390 });
      if (!await notice.waitFor({ timeout: 3000 }).then(() => true, () => false)) { bad(name, '橫放提示', '沒有出現'); continue; }
      for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      if (!await notice.isVisible()) bad(name, '橫放提示', '連按返回／Esc 就關掉了');
      else if ((await notice.locator('img').boundingBox()).height < 60) bad(name, '橫放提示', '小芽苗縮太小');
      const reachable = await page.locator('.app-shell button').evaluateAll((all) => all.filter((b) => {
        const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return top && b.contains(top);
      }).length);
      if (reachable) bad(name, '橫放提示', `底下還有 ${reachable} 個按鈕按得到`);
      for (const [w, h] of [[390, 844], [820, 1180], [1180, 820], [1280, 800]]) {
        await page.setViewportSize({ width: w, height: h });
        if (!await notice.waitFor({ state: 'detached', timeout: 3000 }).then(() => true, () => false)) bad(name, '橫放提示', `${w}×${h} 還在`);
      }
      if (page.url() !== url) bad(name, '橫放提示', '轉直後換頁了');
    }
    for (const lessonId of ids) {
      await open(`/lesson/${lessonId}`);
      for (const [w, h] of [[360, 640], [390, 844], [768, 1024], [820, 1180], [1024, 768], [1280, 800]]) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(60); screens++;
        const problem = await page.locator('.map-title').evaluate((title) => {
          const range = document.createRange(); range.selectNodeContents(title);
          const text = range.getBoundingClientRect(), box = title.getBoundingClientRect(), back = document.querySelector('.topbar .round-btn').getBoundingClientRect();
          const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
          if (lines > 1) return `折成 ${lines} 行`;
          if (text.left < box.left + 10 || text.right > box.right - 10) return '字超出木牌';
          // 返回鈕是圓的、木牌四角也是圓的（約 24px），照圓角量，至少留 4px。
          const r = Math.min(24, box.height / 2), cx = back.x + back.width / 2, cy = back.y + back.height / 2;
          const nearX = Math.min(Math.max(cx, box.left + r), box.right - r), nearY = Math.min(Math.max(cy, box.top + r), box.bottom - r);
          if (Math.hypot(cx - nearX, cy - nearY) - r - back.width / 2 < 4) return '木牌碰到返回鈕';
          return '';
        });
        if (problem) bad(`${lessonId} 地圖 ${w}×${h}`, '關名', problem);
      }
    }
    await ctx.close();
  }
  if (!QUICK && !SELFTEST_BLOCKER) await auditRotateAndTitles();
  // 看板 #558：五尺寸同時平行會讓瀏覽器 target crash（exit 3、無擋點筆數），
  // 部署快檢因此跑不完。改同時最多 2 個尺寸：尺寸、畫面與判定全不減，
  // 同一 --quick 實測 440 畫面／7076 次互擋檢查／0 筆跑完。
  const CONCURRENCY = 2;
  for (let i = 0; i < VIEWPORTS.length; i += CONCURRENCY) {
    await Promise.all(VIEWPORTS.slice(i, i + CONCURRENCY).map(auditViewport));
  }
  await browser.close();
  const byKind = {}; for (const f of findings) byKind[f.kind] = (byKind[f.kind] || 0) + 1;
  fs.writeFileSync(path.join(OUT, 'findings.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), screens, checks: totalChecks, viewports: VIEWPORTS.map(v => v[0]), byKind, consoleErrs: [...consoleErrs], findings }, null, 1));
  console.log(`看了 ${screens} 個畫面狀態、互擋檢查 ${totalChecks} 次；問題 ${findings.length} 筆`, JSON.stringify(byKind));
  const top = {}; for (const f of findings) { const k = f.kind + ' | ' + f.what; (top[k] = top[k] || { n: 0, vps: new Set(), ex: f.screen, over: 0 }); top[k].n++; top[k].vps.add(f.vp); top[k].over = Math.max(top[k].over, f.over); }
  for (const [k, v] of Object.entries(top).sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(`${v.n}× [${[...v.vps].join(',')}] 最多超出 ${v.over}px｜${k}｜例：${v.ex}`);
  if (consoleErrs.size) console.log('console 錯誤', [...consoleErrs].slice(0, 6));
  const advisory = ['拖一次沒成功'];
  if (SELFTEST_BLOCKER) {
    const caught = findings.some((f) => f.kind === '可點元素被擋');
    console.log(caught ? 'selftest-blocker：舊擋點有被抓到（證明稽核會失敗）' : 'selftest-blocker：沒抓到擋點，稽核失效');
    process.exit(caught ? 0 : 2);
  }
  process.exit(findings.some((f) => !QUICK || (f.kind !== '圖沒載到' && !advisory.includes(f.kind))) || (!QUICK && consoleErrs.size) ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(3); });

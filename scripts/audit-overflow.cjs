// 國小認字寫字：畫面超出／被裁切稽核（Hank 12/15：「注意這個圖超出畫面的現象 要增加驗證避免」）
// 用法：node scripts/audit-overflow.cjs <網址，結尾要有 /> <輸出資料夾> [--quick]
//   每個畫面、每一題小測驗（作答中／答對後／做完）在 360、390、412 寬的手機和 1024×768 平板各看一次：
//   1. 任何看得到的圖、字、按鈕超出螢幕左右邊   2. 被外層容器裁掉（overflow hidden 也算）
//   3. 整頁可以左右捲   4. 頁面不能捲、按鈕卻在螢幕下方   5. 圖沒載到（佔位框）
//   6. UI 文字自動換行（看板 #177，Hank #131「ui不該自動換行，換行會影響排版」）：
//      標題、按鈕、標籤、導覽、卡片文字等逐元件量文字行數，超過一行就記一筆；
//      同時量 nowrap 文字被裁切/省略（scrollWidth > clientWidth 且 overflow 隱藏或 ellipsis），
//      以及可點元件被其他元件蓋住（3×3 點 elementFromPoint，整顆要可點）。
//      長文例外（設計上多行，逐處列明，其餘一律單行）：
//        p 段落、.story-text 故事內文、.about-link-note 關於頁連結註記、
//        .setting-desc 設定說明、.companion-bubble-text 陪伴台詞氣泡（句子台詞）、.lesson-chars 課程生字清單（逐字排列字表）、
//        （about-/parent-/support- 前綴不整包豁免：課名與面板/關於標題是 UI 標題，捲動全頁都要量）
//        ruby/rt 注音（直排在字右邊）、.ruby-line 句子注音列（逐字 ruby 排列）、
//        .quiz-bank-choice 題庫選項（拼句的選項是一整句，最長 18 字）、
//        textarea/input 輸入內容、.dictation-* 默寫句子（句子本身可多行排列字卡外文字）。
//   有問題的畫面會存截圖；結束碼 1＝有問題。--quick 只跑前兩課（部署前的快檢）。
//   AUDIT_VP=p360,p390 只跑指定螢幕（分批跑避逾時用，不放寬檢查）。
const path = require('path'), fs = require('fs'), os = require('os');
// 跟 src/art/Art.tsx 的 artHash 同一種算法：圖片說明 → 圖檔名
const artHash = (text) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36).padStart(7, '0');
};
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(path.dirname(fs.realpathSync(path.join(os.homedir(), '.local/share/aihankapps-report-runner/pw/package.json'))), 'node_modules/playwright')); }
const CHANNEL = process.env.AUDIT_CHANNEL === 'none' ? undefined : process.env.AUDIT_CHANNEL;
const BASE = process.argv[2], OUT = process.argv[3], QUICK = process.argv.includes('--quick');
if (require.main === module) {
  // 網址後面會直接接 content/index.json 和 #/畫面，不能帶 ?qa=1 這類參數（12/22 帶了就讀到網頁、整支當掉，主線快檢等於沒跑）
  if (!BASE || !BASE.endsWith('/') || !OUT) { console.error('用法：node scripts/audit-overflow.cjs <網址/，結尾要是 /、不帶參數> <輸出資料夾> [--quick]'); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true });
}
const VIEWPORTS = [['p360short', 360, 640], ['p360', 360, 740], ['p390', 390, 844], ['p412', 412, 915], ['ipad', 1024, 768], ['p390big', 390, 844]];
// 12/26：手機系統字放大 135%。字大了多換一行沒關係，只抓被切掉、超出畫面
const BIG_TEXT = 'p390big', BIG_KINDS = ['整頁可左右捲', '超出螢幕左右', '被容器左右裁掉', '被容器上下裁掉', 'UI文字被裁切'];

function auditInPage() {
  const vw = innerWidth, vh = innerHeight, out = [];
  const modal = document.querySelector('dialog[open]');
  const sig = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '') +
    (el.dataset && el.dataset.testid ? `[${el.dataset.testid}]` : '') + (el.dataset && el.dataset.artId ? `<${el.dataset.artId}>` : '');
  const skip = (el) => (modal && !modal.contains(el)) || el.closest('.screen-bg, .quiz-demo, .star-burst, [class*="visually-hidden"], .sr-only, [data-audit-ignore]');
  const practice = document.querySelector('.flow-stroke, .flow-word, .flow-sentence, .quiz-screen:has([data-testid="btn-next"])');
  if (practice && !modal) {
    for (const el of practice.querySelectorAll('[data-testid="btn-next"], [data-testid="btn-say"], [data-testid="btn-replay"], [data-testid="btn-rewrite"], .flow-prompt-audio button, [data-testid="writer-box"], .quiz-pic, .practice-lesson-art, .sentence-done .emoji-pic, [data-testid="tile"], [data-testid="slot"]')) {
      if (skip(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 1 && r.height > 1 && (r.bottom > vh + 2 || r.top < -2)) {
        out.push({ kind: '練習主要內容不在首屏', what: sig(el), over: Math.round(Math.max(r.bottom - vh, -r.top)) });
      }
    }
  }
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

  // ───── 看板 #177：UI 文字不自動換行＋裁切＋可點被蓋 ─────
  // 長文例外只豁免說明文字本身（段落/故事/連結註記/設定說明/台詞/生字清單/注音/默寫），
  // 不整包豁免 about-/parent-/support- 前綴：家長頁課名、關於頁標題、福利社面板標題
  // 都是 UI 標題，捲動下方也要量到、不得換行（#177 muse-9 退回根因）。
  const LONG_FORM = 'p, .story-text, .about-link-note, .setting-desc, .companion-bubble-text, .lesson-chars, ruby, rt, .ruby-line, textarea, input, [class*="dictation-"], .quiz-bank-choice';
  const lineTopsOf = (el) => {
    const tops = [];
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        if (!tops.some((t) => Math.abs(t - r.top) < Math.max(4, r.height * 0.4))) tops.push(r.top);
      }
    }
    return tops;
  };
  for (const el of document.querySelectorAll('body *')) {
    if (skip(el) || el.closest(LONG_FORM)) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const text = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 16);
    const lines = lineTopsOf(el).length;
    if (lines > 1) out.push({ kind: 'UI文字換行', what: `${sig(el)}「${text}」${lines}行`, over: lines, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
    if ((/hidden|clip/.test(cs.overflowX) || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1) {
      out.push({ kind: 'UI文字被裁切', what: `${sig(el)}「${text}」`, over: el.scrollWidth - el.clientWidth, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
    }
  }
  // 可點元件整顆可點：3×3 點最上層不是自己/祖先/子孫就記被蓋（對話框蓋住背景是設計，skip 已處理 modal 外）
  const CLICK = 'button, a[href], [role="button"], input:not([type="hidden"]), select, textarea, [data-testid="tile"], [data-testid="slot"], .station';
  for (const el of document.querySelectorAll(CLICK)) {
    if (skip(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0 || cs.pointerEvents === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    let covered = 0, total = 0, by = null;
    for (const fx of [0.25, 0.5, 0.75]) for (const fy of [0.25, 0.5, 0.75]) {
      const x = r.left + r.width * fx, y = r.top + r.height * fy;
      if (x < 0 || y < 0 || x >= vw || y >= vh) continue;
      total++;
      const top = document.elementFromPoint(x, y);
      if (top && top !== el && !el.contains(top) && !top.contains(el) && !skip(top)) { covered++; by = by || top; }
    }
    if (covered > 0) {
      const name = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 12);
      out.push({ kind: '可點被蓋住', what: `${sig(el)}「${name}」被 ${sig(by)} 蓋住 ${covered}/${total}點`, over: covered, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
    }
  }
  const seen = new Set();
  return out.filter((o) => { const k = o.kind + '|' + o.what; if (seen.has(k)) return false; seen.add(k); return true; });
}

// 看板 #177：匯出 auditInPage 給反例 fixture 共用同一套檢查（舊換行遮擋版面必須失敗）
module.exports = { auditInPage };
if (require.main === module) (async () => {
  const browser = await pw.chromium.launch({
    ...(CHANNEL ? { channel: CHANNEL } : {}),
    ...(process.env.AUDIT_EXECUTABLE ? { executablePath: process.env.AUDIT_EXECUTABLE } : {}),
  });
  const findings = []; let screens = 0; const consoleErrs = new Set();
  const get = async (p) => (await (await fetch(BASE + p)).json());
  const index = await get('content/index.json');
  const lessonIds = []; JSON.stringify(index, (k, v) => { if (k === 'id' && typeof v === 'string' && /^k\d/.test(v)) lessonIds.push(v); return v; });
  const lessons = {}; for (const id of [...new Set(lessonIds)]) { try { lessons[id] = await get(`content/${id}.json`); } catch { } }
  const ids = Object.keys(lessons).slice(0, QUICK ? 2 : 999);
  async function auditViewport([vn, w, h]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: vn !== 'ipad', isMobile: vn === BIG_TEXT });
    // 本機預覽沒有後端，使用次數的回報一定 404；在這裡接住，其他 404 照樣算錯（看板 #808）
    await ctx.route('**/api/aihankapps/kids-events/**', r => r.fulfill({ status: 204, body: '' }));
    const page = await ctx.newPage();
    // Test fixtures take effect in the new document, after the old page
    // has settled and persisted its final foreground time.
    await page.addInitScript(() => {
      // 看板 #203：語音提示點外消失會吞掉第一次點擊；稽核 fixture 先標已看，
      // 避免提示出現時機（800ms）與支援面板點擊競態。提示本身由互擋稽核覆蓋。
      localStorage.setItem('chinesewords-voice-note-seen', '1');
      const payload = sessionStorage.getItem('overflow-audit-progress');
      if (payload === null) return;
      sessionStorage.removeItem('overflow-audit-progress');
      if (payload === 'clear') localStorage.removeItem('chinesewords-progress');
      else localStorage.setItem('chinesewords-progress', payload);
    });
    page.on('console', (m) => { if (m.type() === 'error') consoleErrs.add(vn + ' ' + m.text().slice(0, 120)); });
    // 看板 #808：404 逐筆記完整 URL，不只 console 截斷文字。
    page.on('response', (r) => { if (r.status() >= 400) consoleErrs.add(vn + ' HTTP ' + r.status() + ' ' + r.url()); });
    page.on('pageerror', (e) => consoleErrs.add(vn + ' PE ' + String(e).slice(0, 120)));
    const check = async (label) => {
      await page.waitForTimeout(75);
      if (vn === BIG_TEXT) { await page.addStyleTag({ content: 'html, body { -webkit-text-size-adjust: 135% !important; text-size-adjust: 135% !important; }' }); await page.waitForTimeout(300); }
      const f = (await page.evaluate(auditInPage)).filter((x) => vn !== BIG_TEXT || BIG_KINDS.includes(x.kind)); screens++;
      if (f.length) {
        if (process.env.AUDIT_DEBUG) console.log(vn, label, JSON.stringify(f));
        const shot = `${vn}-${screens}-${label.replace(/[^\w一-鿿-]+/g, '_')}.png`;
        const capture = !process.env.AUDIT_SKIP_MISSING_ART_SHOTS || f.some(x => x.kind !== '圖沒載到');
        if (capture) await page.screenshot({ path: path.join(OUT, shot) });
        for (const x of f) findings.push({ vp: vn, screen: label, ...x, ...(capture ? { shot } : {}) });
      }
    };
    const goto = async (hash) => { await page.goto(BASE + '#' + hash, { waitUntil: 'load' }); await page.evaluate((hh) => { if (location.hash !== '#' + hh) location.hash = hh; }, hash); await page.waitForLoadState('networkidle').catch(() => { }); await page.waitForTimeout(350); };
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
    const drag = async (char) => {
      const tile = page.getByTestId('tile').and(page.locator(`[data-char="${char}"]`)).first(), slot = page.locator('[data-testid="slot"]:not([data-filled="true"])').first();
      if (!(await tile.count()) || !(await slot.count())) return false;
      await slot.scrollIntoViewIfNeeded(); await tile.scrollIntoViewIfNeeded();
      const tb = await tile.boundingBox(), sb = await slot.boundingBox(); if (!tb || !sb) return false;
      await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.mouse.down();
      await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(200); return true;
    };
    for (const hsh of ['/', '/settings', '/about', '/parent']) { await goto(hsh); await check('頁面 ' + hsh); }
    if (vn === BIG_TEXT) { await ctx.close(); return; }

    // Load isolated, synthetic 40-star progress and visit the support panel.
    await page.evaluate(() => sessionStorage.setItem('overflow-audit-progress', JSON.stringify({
      version: 1, quizStars: { 'k1-01': Array(14).fill(3) },
    })));
    await goto('/'); await page.reload(); await page.locator('[data-support-locked="true"]').first().click();
    const supportPanel = page.getByTestId('support-panel');
    await supportPanel.waitFor(); await check('四十星家長面板');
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
    await page.evaluate(() => sessionStorage.setItem('overflow-audit-progress', 'clear'));
    await page.reload();

    // #905 起出題會去重／避相鄰同題而換位，稽核不假設畫面順序＝資料順序：
    // 照現題 aria-label（句子＋空格位置）回查資料裡那一題的答案再拖。
    const currentQuizItem = async (lesson, qi) => {
      const aria = await page.locator('.quiz-sentence').first().getAttribute('aria-label').catch(() => null);
      const written = aria?.match(/^句子：(.+)，空格要填哪個字$/)?.[1];
      if (!written) return null;
      const candidates = lesson.quizzes[qi].items.filter((x) =>
        x.ruby.map((r, i) => (i === x.blank ? '空格' : r.c)).join('') === written);
      if (candidates.length <= 1) return candidates[0] ?? null;
      // 空格句相同、只差答案字時，先看畫面放的是哪一張題圖，
      // 如「空格手拍一下」左手／右手兩題選項集合也相同、只有圖不同。
      // 圖片說明在作答前會把答案字遮成「空格」，左手、右手念起來一樣，不能拿來認題。
      const artId = await page.locator('[data-testid="quiz-pic"] [data-art-id]').first().getAttribute('data-art-id').catch(() => null);
      const byArt = candidates.filter((x) => `${lesson.id}/${artHash(x.art)}` === artId);
      if (byArt.length === 1) return byArt[0];
      // 再用畫面字卡集合消歧（如「空格個蘋果」二／一）。
      const tiles = await page.getByTestId('tile').evaluateAll((els) => els.map((el) => el.dataset.char).sort().join(''));
      return candidates.find((x) => [...x.options].sort().join('') === tiles) ?? candidates[0];
    };

    // Test the first quiz with five wrong attempts (no simulated state changes).
    const exhaustedLesson = lessons['k1-00'] ?? lessons[ids[0]];
    await seedLearned(exhaustedLesson);
    await goto(`/lesson/${exhaustedLesson.id}/quiz/0`);
    const firstItem = await currentQuizItem(exhaustedLesson, 0) ?? exhaustedLesson?.quizzes?.[0]?.items?.[0];
    const wrongChar = firstItem?.options.find(option => option !== firstItem.answer);
    if (!wrongChar) throw new Error('缺少可驗證零顆心的測驗');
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
      await page.evaluate(() => sessionStorage.setItem('overflow-audit-progress', 'clear'));
      await page.reload();
      const L = lessons[id];
      await goto(`/lesson/${id}`); await check(`${id} 地圖`);
      const chars = L.chars.slice(0, QUICK ? 1 : 3);
      for (const c of chars) for (const step of ['stroke', 'word', 'sentence']) {
        await goto(`/lesson/${id}/char/${encodeURIComponent(c.char)}/${step}`);
        await check(`${id} ${c.char} ${step}`);
        const scatter = page.getByTestId('btn-scatter');
        if (step === 'sentence' && await scatter.isVisible()) {
          await scatter.click();
          await check(`${id} ${c.char} 拼句拖字卡`);
        }
      }

      await seedLearned(L);
      for (let qi = 0; qi < L.quizzes.length; qi++) {
        await goto(`/lesson/${id}/quiz/${qi}`);
        // 去重後題數可能少於資料筆數，照畫面「共 N 題」走，不照資料長度。
        const progText = await page.getByTestId('quiz-progress').textContent().catch(() => '');
        const total = Number(progText?.match(/共\s*(\d+)\s*題/)?.[1]) || L.quizzes[qi].items.length;
        for (let ii = 0; ii < total; ii++) {
          const it = await currentQuizItem(L, qi) ?? L.quizzes[qi].items[ii];
          await check(`${id} 測驗${qi + 1} 第${ii + 1}題 作答中`);
          let ok = await drag(it.answer);
          const nextBtn = page.locator('[data-testid="btn-next"]:enabled');
          if (ok && !(await nextBtn.waitFor({ timeout: 7000 }).then(() => true, () => false))) {
            findings.push({ vp: vn, screen: `${id} 測驗${qi + 1} 第${ii + 1}題`, kind: '拖一次沒成功',
              what: `把「${it.answer}」拖進空格第一次沒算答對`, over: 0 });
            ok = await drag(it.answer) && await nextBtn.waitFor({ timeout: 7000 }).then(() => true, () => false);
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
      if (L.story || L.stories) {
        await goto(`/lesson/${id}/story`);
        await check(`${id} 故事書`);
      }
    }
    await ctx.close();
  }
  const vps = process.env.AUDIT_VP ? VIEWPORTS.filter(([vn]) => process.env.AUDIT_VP.split(',').includes(vn)) : VIEWPORTS;
  for (let i = 0; i < vps.length; i += 5) {
    await Promise.all(vps.slice(i, i + 5).map(auditViewport));
  }
  await browser.close();
  const byKind = {}; for (const f of findings) byKind[f.kind] = (byKind[f.kind] || 0) + 1;
  fs.writeFileSync(path.join(OUT, 'findings.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), screens, byKind, consoleErrs: [...consoleErrs], findings }, null, 1));
  console.log(`看了 ${screens} 個畫面狀態；問題 ${findings.length} 筆`, JSON.stringify(byKind));
  const top = {}; for (const f of findings) { const k = f.kind + ' | ' + f.what; (top[k] = top[k] || { n: 0, vps: new Set(), ex: f.screen, over: 0 }); top[k].n++; top[k].vps.add(f.vp); top[k].over = Math.max(top[k].over, f.over); }
  for (const [k, v] of Object.entries(top).sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(`${v.n}× [${[...v.vps].join(',')}] 最多超出 ${v.over}px｜${k}｜例：${v.ex}`);
  if (consoleErrs.size) console.log('console 錯誤', [...consoleErrs].slice(0, 6));
  const advisory = ['拖一次沒成功'];
  process.exit(findings.some((f) => !QUICK || (f.kind !== '圖沒載到' && !advisory.includes(f.kind))) ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(3); });

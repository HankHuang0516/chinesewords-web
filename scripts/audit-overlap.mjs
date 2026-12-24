// 看板 #203：全部畫面/狀態 × overlay × 360/390/1280 互擋稽核（全數，非 --quick）。
// 用法: node scripts/audit-overlap.mjs <baseUrl 結尾 /> <輸出資料夾> [filterSubstring] [--shots <截圖資料夾>]
// 量測：可點中心 elementFromPoint、文字取樣、裝飾重疊、可點配對、overflowX；
// 分類/豁免規則見 scripts/audit-overlap-lib.mjs（附理由，不得掩蓋真擋點）；
// 另跑 overlay 點外消失互動檢查（dialog backdrop/QA/休息/toast/語音/確認框/
// 鎖定面板/強制橫向提示保留/引導消失/StarBurst 不攔點擊）。
// 真擋點 >0 或互動檢查失敗 => 結束碼 1。
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyFindings } from './audit-overlap-lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..');
const args = process.argv.slice(2);
const shotsIdx = args.indexOf('--shots');
const SHOTS = shotsIdx >= 0 ? args[shotsIdx + 1] : '';
const positional = args.filter((a, i) => a !== '--shots' && (shotsIdx < 0 || i !== shotsIdx + 1));
const BASE = positional[0];
const OUT = positional[1] || 'audit-overlap-output';
const FILTER = positional[2] || '';
if (!BASE || !BASE.endsWith('/')) { console.error('用法: node scripts/audit-overlap.mjs <baseUrl/> <輸出資料夾> [filter] [--shots dir]'); process.exit(2); }
mkdirSync(OUT, { recursive: true });
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const lessonsIndex = JSON.parse(readFileSync(join(REPO, 'public/content/index.json'), 'utf8'));
const lessonIds = lessonsIndex.grades.flatMap(g => g.terms.flatMap(t => t.lessons)).map(l => l.id);
const lessonData = id => JSON.parse(readFileSync(join(REPO, `public/content/${id}.json`), 'utf8'));

// ---------- seeds ----------
const learned = chars => Object.fromEntries(chars.map(c => [c, { learnedAt: '2026-12-17T00:00:00Z', writeCount: 2, mistakes: 1, lastPracticedAt: '2026-12-17T00:00:00Z' }]));
function progress({ full = false, supporter = false, stars40 = false, mistakes = false, guidesAll = false } = {}) {
  const p = { version: 1, chars: {}, dictation: {}, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 754, guidesSeen: {} };
  if (supporter) p.supporterConfirmed = true;
  if (full) for (const id of lessonIds) {
    const d = lessonData(id);
    p.chars[id] = learned(d.chars.map(c => c.char));
    p.quizStars[id] = d.quizzes.map(() => 3);
    p.storyRead[id] = true;
  }
  if (stars40) { // >=40 星、k1b-12 未學 => 福利社鎖
    for (const id of ['k1-00', 'k1-01', 'k1-02', 'k1-03', 'k1-04', 'k1-05']) { const d = lessonData(id); p.chars[id] = learned(d.chars.map(c => c.char)); p.quizStars[id] = d.quizzes.map(() => 3); }
  }
  if (mistakes) p.quizMistakes = [
    { lessonId: 'k1-01', quizIndex: 0, itemIndex: 0, chose: '手', at: '2026-12-17T01:00:00Z' },
    { lessonId: 'k1b-12', quizIndex: 3, itemIndex: 4, chose: '天', at: '2026-12-17T02:00:00Z' },
  ];
  if (guidesAll) for (const id of lessonIds) {
    const d = lessonData(id);
    p.guidesSeen[`quiz:${id}:0`] = true; p.guidesSeen[`story:${id}`] = true;
    for (const c of d.chars) for (const k of ['stroke', 'word', 'sentence', 'sentence-build', 'dictation']) p.guidesSeen[`${k}:${id}:${c.char}`] = true;
  }
  return p;
}
const unlocked = (id, extra = {}) => { const p = progress(extra); const d = lessonData(id); p.chars[id] = learned(d.chars.map(c => c.char)); p.quizStars[id] = d.quizzes.map(() => 3); p.storyRead[id] = true; return p; };

// ---------- in-page measurement ----------
function measureInPage() {
  const vw = innerWidth, vh = innerHeight;
  const label = el => {
    if (!el || el === document.documentElement) return 'html';
    if (el === document.body) return 'body';
    const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '';
    const tid = el.dataset?.testid ? `[data-testid=${el.dataset.testid}]` : '';
    const art = el.dataset?.artId ? `[art=${el.dataset.artId}]` : '';
    const txt = (el.innerText || el.getAttribute?.('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 28);
    return `${el.tagName.toLowerCase()}${cls}${tid}${art}${txt ? '「' + txt + '」' : ''}`;
  };
  const rectOf = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
  const styleOf = el => { const s = getComputedStyle(el); return { pos: s.position, z: s.zIndex, pe: s.pointerEvents, op: s.opacity, bg: s.backgroundColor }; };
  const inClosedDetails = el => {
    const d = el.closest?.('details:not([open])');
    return Boolean(d && !el.closest('summary'));
  };
  const hiddenish = el => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return true;
    if (el.closest('.sr-only,.home-visually-hidden,.r3-story-visually-hidden,[hidden]')) return true;
    if (inClosedDetails(el)) return true;
    const r = el.getBoundingClientRect();
    if (r.width <= 1 && r.height <= 1) return true;
    // 長故事分段翻頁：整個字都在文字窗外面＝翻過去了、看不到；切到一半的還是算看得到，照樣檢查
    //（一個字都不能少由 e2e/story-long-pages.spec.ts 檢查）
    const view = el.closest('.story-window')?.getBoundingClientRect();
    if (view && !el.contains(el.closest('.story-window')) && (r.bottom <= view.top + 1 || r.top >= view.bottom - 1)) return true;
    return false;
  };
  const overlayOf = el => {
    if (!el?.closest) return '';
    if (el.closest('[data-testid="qa-jump-menu"],[data-testid="qa-jump-backdrop"]')) return 'qa-jump-menu';
    if (el.closest('[data-testid="qa-jump-btn"]')) return 'qa-jump-btn';
    if (el.closest('.rest-reminder,[data-testid="rest-backdrop"]')) return 'rest-reminder';
    if (el.closest('.toast')) return 'toast';
    return '';
  };
  const transientOf = el => Boolean(el?.closest?.('.star-burst,.gesture-guide,.overlay-scrollbar,.tile-floating,.stroke-mistake-hint,.quiz-demo'));
  const peNoneChain = el => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (getComputedStyle(n).pointerEvents === 'none') return true;
    }
    return false;
  };
  const metaOf = (el, point) => {
    if (!el || el === document.body || el === document.documentElement) return {};
    const s = getComputedStyle(el);
    const transparent = s.backgroundColor === 'rgba(0, 0, 0, 0)'
      && s.backgroundImage === 'none' && s.boxShadow === 'none'
      && ['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth']
        .every(k => parseFloat(s[k]) === 0);
    let visualCover = false;
    if (point) {
      const visuals = el.matches?.('img,svg,canvas,video') ? [el] : [...(el.querySelectorAll?.('img,svg,canvas,video') || [])];
      visualCover = visuals.some(v => {
        const r = v.getBoundingClientRect();
        return point.x >= r.left && point.x <= r.right && point.y >= r.top && point.y <= r.bottom
          && getComputedStyle(v).visibility !== 'hidden' && Number(getComputedStyle(v).opacity) > 0;
      });
    }
    let clippedX = false;
    const r = el.getBoundingClientRect();
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const ns = getComputedStyle(n);
      if (/(hidden|clip)/.test(ns.overflowX)) {
        const nr = n.getBoundingClientRect();
        if (r.left < nr.left - 1 || r.right > nr.right + 1) clippedX = true;
        break;
      }
    }
    let fixed = false;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const pos = getComputedStyle(n).position;
      if (pos === 'fixed' || pos === 'sticky') { fixed = true; break; }
    }
    return {
      fixed,
      inModal: Boolean(el.closest?.('dialog[open]')),
      overlay: overlayOf(el),
      transient: transientOf(el),
      peNone: peNoneChain(el),
      transparent,
      visualCover,
      interactive: Boolean(el.matches?.('button,a[href],input,select,textarea,summary,[role="button"]')),
      backdrop: /-backdrop$/.test(el.dataset?.testid || ''),
      clippedX,
    };
  };
  // 繪製順序近似判定：positioned 且 z-index 較大者在上；同級比 DOM 順序。
  // 用於 pointer-events:none 的 victim（提示 pill/toast）：elementFromPoint
  // 穿透它，不能證明它被蓋，須看它是否畫在 blocker 之上。
  const paintAbove = (a, b) => {
    if (!a || !b || a === b) return false;
    const rank = el => {
      const st = getComputedStyle(el);
      const positioned = st.position !== 'static';
      const z = st.zIndex === 'auto' ? 0 : Number(st.zIndex) || 0;
      return (positioned ? 1000 : 0) + z;
    };
    const ra = rank(a), rb = rank(b);
    if (ra !== rb) return ra > rb;
    return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING);
  };
  const opaqueAt = (el, x, y) => { try { const img = el.matches?.('img') ? el : el.querySelector?.('img'); if (!img?.naturalWidth) return true; const r = img.getBoundingClientRect(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const px = Math.floor((x - r.left) / r.width * img.naturalWidth), py = Math.floor((y - r.top) / r.height * img.naturalHeight); return g.getImageData(px, py, 1, 1).data[3] > 200; } catch { return true; } };
  const els = [...document.querySelectorAll('body *')];
  els.forEach((el, i) => el.dataset.invId = String(i));
  const findings = []; const seen = new Set();
  const counts = { clickables: 0, texts: 0, decor: 0, overflowChecks: 0, pairs: 0 };
  const add = (kind, victim, blocker, evidence, point) => {
    const key = `${kind}|${victim?.dataset?.invId}|${blocker?.dataset?.invId}`;
    if (seen.has(key)) return; seen.add(key);
    const victimMeta = metaOf(victim, point);
    if (victim && blocker) victimMeta.aboveBlocker = paintAbove(victim, blocker);
    findings.push({ kind, victim: victim ? label(victim) : '', victimRect: victim ? rectOf(victim) : null,
      victimMeta,
      blocker: blocker ? label(blocker) : '', blockerRect: blocker ? rectOf(blocker) : null,
      blockerMeta: metaOf(blocker, point),
      blockerStyle: blocker ? styleOf(blocker) : null, evidence });
  };
  const docW = Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0);
  counts.overflowChecks++;
  if (docW > vw + 1) add('overflowX-doc', document.body, null, { scrollW: docW, innerW: vw, over: docW - vw });
  const overflowEls = [];
  for (const el of els) {
    if (hiddenish(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0) continue;
    if (r.right > vw + 1 || r.left < -1) overflowEls.push(el);
  }
  for (const el of overflowEls) {
    const r = el.getBoundingClientRect();
    const parentOut = overflowEls.some(o => o !== el && o.contains(el) && o.getBoundingClientRect().left <= r.left + 1 && o.getBoundingClientRect().right >= r.right - 1);
    if (parentOut) continue;
    counts.overflowChecks++;
    add('overflowX-el', el, null, { left: Math.round(r.left), right: Math.round(r.right), innerW: vw, overRight: Math.round(r.right - vw), overLeft: Math.round(-r.left) });
  }
  const clickables = els.filter(el => {
    if (hiddenish(el) || el.disabled) return false;
    return el.matches('button,a[href],input,select,textarea,summary,[role="button"],[data-testid="slot"],.dictation-board,label.big-btn');
  });
  const textEls = els.filter(el => {
    if (hiddenish(el)) return false;
    if (el.closest('[aria-hidden="true"]')) return false;
    return [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  });
  const decorEls = els.filter(el => {
    if (hiddenish(el) || el.classList.contains('art-inline')) return false;
    return el.matches('img,.art-slot,.gesture-hand,.gesture-caption,.burst-star,.overlay-scrollbar-thumb,.tile-floating,.stroke-mistake-hint,.screen-bg-img,.companion-stage .ai-decor,.mascot-reaction,.r2-quiz-mascot,.r3-word-mascot,.clay-map-kids,.clay-map-mascot,.r1-about-kids,.r1-about-girl,.clay-settings-girl,.r3-story-sleeping,.practice-lesson-art,.r1-learning-mascot,.r2-stroke-mascot,.r1-parent-dad,.r1-parent-mom,.r1-parent-sprout,.quiz-result-mascot,.course-award .art-slot');
  });
  counts.clickables = clickables.length; counts.texts = textEls.length; counts.decor = decorEls.length;
  // 文字 victim 用字形框（range rect，文件座標）而非元素框：標題/段落框
  // 常橫跨全寬，裝飾圖壓到框邊不等于蓋字（真圖情境：筆順標題框被聽/重播
  // 鈕圖壓邊、about 段落框被女孩圖壓角，字形皆未被蓋）。
  const glyphRects = new Map();
  for (const el of textEls) {
    const rects = [];
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const rr of range.getClientRects()) {
        if (rr.width > 2 && rr.height > 2) rects.push({ x: rr.x + scrollX, y: rr.y + scrollY, w: rr.width, h: rr.height });
      }
    }
    glyphRects.set(el.dataset.invId, rects.slice(0, 12));
  }
  const isFixedDecor = d => {
    for (let n = d; n && n !== document.body; n = n.parentElement) {
      const pos = getComputedStyle(n).position;
      if (pos === 'fixed' || pos === 'sticky') return true;
    }
    return false;
  };
  const checkedClick = new Set(), checkedText = new Set();
  const docH = Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0);
  const maxScroll = Math.max(0, docH - vh);
  const steps = [];
  for (let y = 0; y <= maxScroll; y += Math.max(200, vh * 0.85)) steps.push(y);
  if (!steps.length || steps[steps.length - 1] !== maxScroll) steps.push(maxScroll);
  for (const y of steps.slice(0, 300)) {
    scrollTo(0, y);
    for (const el of clickables) {
      if (checkedClick.has(el.dataset.invId)) continue;
      const r = el.getBoundingClientRect();
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      if (cx < 0 || cx >= vw || cy < 0 || cy >= vh) continue;
      checkedClick.add(el.dataset.invId);
      const top = document.elementFromPoint(cx, cy);
      if (top && top !== el && !el.contains(top)) {
        add('click-center-blocked', el, top, { point: `${Math.round(cx)},${Math.round(cy)}`, scrollY: Math.round(scrollY), topIsAncestor: top.contains(el) }, { x: cx, y: cy });
      }
    }
    for (const el of textEls) {
      if (checkedText.has(el.dataset.invId)) continue;
      const rects = [];
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.textContent.trim()) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const rr of range.getClientRects()) if (rr.width > 2 && rr.height > 2) rects.push(rr);
      }
      let sampled = false;
      for (const rr of rects.slice(0, 6)) {
        const cx = rr.x + rr.width / 2, cy = rr.y + rr.height / 2;
        if (cx < 0 || cx >= vw || cy < 0 || cy >= vh) continue;
        sampled = true;
        const top = document.elementFromPoint(cx, cy);
        if (top && top !== el && !el.contains(top) && !top.contains(el)
          && !(peNoneChain(el) && paintAbove(el, top))) {
          add('text-covered', el, top, { point: `${Math.round(cx)},${Math.round(cy)}`, textRect: { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height) }, scrollY: Math.round(scrollY) }, { x: cx, y: cy });
        }
      }
      if (sampled) checkedText.add(el.dataset.invId);
    }
    for (const d of decorEls) {
      const dr = d.getBoundingClientRect();
      if (dr.bottom < 0 || dr.top > vh || dr.width === 0) continue;
      if (d.closest('.screen-bg')) continue;
      // fixed/sticky 裝飾（返回鈕圖等）只在初始版面（捲回頂部）判定：
      // 捲動中內容從固定鈕下方通過是浮動導覽的設計，不是互擋（真圖情境
      // 一顆返回鈕圖在長頁捲動步中壓過 526 個文字/按鈕框）。初始版面就
      // 蓋住內容仍判真擋點；捲動中中心可點由 click-center 檢查把關。
      if (scrollY > 2 && isFixedDecor(d)) continue;
      for (const victim of [...clickables, ...textEls]) {
        if (victim === d || victim.contains(d) || d.contains(victim)) continue;
        const isClickable = victim.matches('button,a,input,[role="button"]');
        const vr = victim.getBoundingClientRect();
        // 文字 victim 以字形框判定（見 glyphRects），可點 victim 用元素框。
        const boxes = isClickable
          ? [{ x: vr.x, y: vr.y, w: vr.width, h: vr.height }]
          : (glyphRects.get(victim.dataset.invId) || []).map(g => ({ x: g.x - scrollX, y: g.y - scrollY, w: g.w, h: g.h }));
        for (const box of boxes) {
          const ox = Math.min(dr.right, box.x + box.w) - Math.max(dr.left, box.x);
          const oy = Math.min(dr.bottom, box.y + box.h) - Math.max(dr.top, box.y);
          if (ox < 8 || oy < 8) continue;
          const cx = Math.max(dr.left, box.x) + ox / 2, cy = Math.max(dr.top, box.y) + oy / 2;
          if (cx < 0 || cx >= vw || cy < 0 || cy >= vh) continue;
          const top = document.elementFromPoint(cx, cy);
          const decorOnTop = top && (top === d || d.contains(top));
          const peNone = peNoneChain(d);
          if (decorOnTop || peNone) {
            if (peNone && !decorOnTop && top && (top === victim || victim.contains(top))) continue;
            if (peNone && !decorOnTop && (!paintAbove(d, victim) || !opaqueAt(d, cx, cy))) continue; // #821 pointer-events:none 蓋住也算擋
            // victim pointer-events:none 且畫在裝飾之上（提示 pill/toast）：
            // elementFromPoint 穿透它回報裝飾圖，文字實際可見，不算蓋。
            if (peNoneChain(victim) && paintAbove(victim, d)) continue;
            add(isClickable ? 'decor-over-clickable' : 'decor-over-text', victim, d,
              { overlap: `${Math.round(ox)}x${Math.round(oy)}`, overlapArea: Math.round(ox * oy), victimArea: Math.round(box.w * box.h), pct: Math.round(100 * ox * oy / Math.max(1, box.w * box.h)), point: `${Math.round(cx)},${Math.round(cy)}`, scrollY: Math.round(scrollY) }, { x: cx, y: cy });
            break;
          }
        }
      }
    }
  }
  for (const sc of els.filter(el => el.scrollHeight > el.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(el).overflowY))) {
    for (let top = 0; top <= sc.scrollHeight - sc.clientHeight; top += Math.max(120, sc.clientHeight * 0.8)) {
      sc.scrollTop = top;
      for (const el of clickables.filter(e => sc.contains(e))) {
        if (checkedClick.has(el.dataset.invId)) continue;
        const r = el.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
        if (cx < 0 || cx >= vw || cy < 0 || cy >= vh) continue;
        checkedClick.add(el.dataset.invId);
        const topEl = document.elementFromPoint(cx, cy);
        if (topEl && topEl !== el && !el.contains(topEl)) add('click-center-blocked', el, topEl, { point: `${Math.round(cx)},${Math.round(cy)}`, innerScroll: Math.round(top) }, { x: cx, y: cy });
      }
      for (const el of textEls.filter(e => sc.contains(e))) {
        if (checkedText.has(el.dataset.invId)) continue;
        const r = el.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
        if (cx < 0 || cx >= vw || cy < 0 || cy >= vh) continue;
        checkedText.add(el.dataset.invId);
      }
    }
    sc.scrollTop = 0;
  }
  // 配對重疊一律在捲回頂部（初始版面）量：in-flow 元件文件座標與捲動位置
  // 無關，但 position:fixed 的返回鈕沒有文件座標，若在 setup 留下的任意
  // 捲動位置量，捲動中從固定鈕下方通過的內容會被誤判成配對重疊，且結果
  // 隨頁高/圖載入而變（CI 紅 1 筆：家長頁展開鈕捲到固定返回鈕下方）。
  // 判定門檻與分類不變：固定鈕在頂部版面蓋住內容仍判真擋點，捲動中
  // 中心是否可點由上方逐捲動步的 click-center 檢查把關。
  scrollTo({ top: 0, left: 0, behavior: 'instant' });
  const rects = clickables.map(el => { const r = el.getBoundingClientRect(); return { el, x: r.x, y: r.y + scrollY, w: r.width, h: r.height }; });
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    counts.pairs++;
    if (ox > 4 && oy > 4) add('clickable-overlap-pair', a.el, b.el, { overlap: `${Math.round(ox)}x${Math.round(oy)}` });
  }
  const overlaysPresent = [...document.querySelectorAll('dialog[open],[data-testid="gesture-guide"],.toast,[data-testid="rest-reminder"],[data-testid="qa-jump-menu"],[data-testid="qa-jump-btn"],.star-burst,canvas,.overlay-scrollbar-thumb,.tile-floating,[data-testid="stroke-mistake-hint"],[data-testid="orientation-notice"],.parent-confirm,[data-testid="voice-first-note"],[data-testid="voice-note"],.settings-voice-help')]
    .filter(el => !hiddenish(el) || el.tagName === 'CANVAS').map(el => label(el));
  return {
    findings, counts,
    checked: { clickables: checkedClick.size, texts: checkedText.size },
    unchecked: {
      clickables: clickables.filter(e => !checkedClick.has(e.dataset.invId)).map(e => label(e)),
      texts: textEls.filter(e => !checkedText.has(e.dataset.invId)).map(e => label(e)),
    },
    doc: { scrollW: docW, scrollH: docH, innerW: vw, innerH: vh },
    overlaysPresent,
    mainClass: document.querySelector('main')?.className || '',
  };
}

// ---------- state helpers ----------
// 等畫面穩定：字體＋已在 DOM 的圖片載完（上限封頂，不無限等）。
// CI 有真圖（本地缺圖佔位量不到）：圖未載完就量測/點擊，版面會在量測
// 中途位移、setup 點擊被剛載入的圖攔截，是 CI 與本地落差來源之一。
async function settle(page, capMs = 3000) {
  await Promise.race([
    page.evaluate(async () => {
      try { await document.fonts.ready; } catch {}
      const imgs = [...document.images].filter(i => !i.complete);
      await Promise.all(imgs.map(i => new Promise(res => { i.addEventListener('load', res, { once: true }); i.addEventListener('error', res, { once: true }); })));
      await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
    }).catch(() => {}),
    page.waitForTimeout(capMs).catch(() => {}),
  ]);
}
async function goto(page, hash, wait = 650) {
  await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(wait);
  await settle(page);
}
const clickTile = async (page, char, slotIdx = 0) => {
  await page.locator(`[data-testid="tile"][data-char="${char}"]`).first().click();
  await page.locator(`[data-testid="slot"][data-index="${slotIdx}"]`).click();
  await page.waitForTimeout(250);
};
async function dragTile(page, char, slotIdx = 0) {
  const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first();
  const slot = page.locator(`[data-testid="slot"][data-index="${slotIdx}"]`);
  await slot.scrollIntoViewIfNeeded(); await tile.scrollIntoViewIfNeeded();
  const a = await tile.boundingBox(), b = await slot.boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(300);
}
async function writeChar(page, data, { reversedFirst = false } = {}) {
  await page.waitForFunction(() => document.querySelector('[data-testid="writer-box"]')?.dataset.phase === 'quiz', null, { timeout: 30000 });
  const box = await page.locator('.writer-host svg').boundingBox();
  const scale = (box.width - 24) / 1024;
  const strokes = reversedFirst ? [[...data.hanziWriter.medians[0]].reverse()] : data.hanziWriter.medians;
  for (const stroke of strokes) {
    const pts = stroke.map(([x, y]) => ({ x: box.x + 12 + x * scale, y: box.y + 12 + (900 - y) * scale }));
    await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down();
    for (const pt of pts.slice(1)) await page.mouse.move(pt.x, pt.y, { steps: 3 });
    await page.mouse.up(); await page.waitForTimeout(150);
  }
}
const k101 = lessonData('k1-01'), pai = k101.chars.find(c => c.char === '拍');
const k100 = lessonData('k1-00'), san = k100.chars.find(c => c.char === '三');
const k106 = lessonData('k1-06');
const longSentChar = k106.chars.reduce((a, c) => (Math.max(...c.sentences.map(s => s.ruby.length)) > Math.max(...a.sentences.map(s => s.ruby.length)) ? c : a));
const k102 = lessonData('k1-02'), de = k102.chars.find(c => c.char === '的');

// state: {name, seed, settings, qa, voiceNoteSeen, setup(page), viewports?}
const S = [];
const add = (name, opts) => S.push({ name, ...opts });

// home / entry
add('home-empty', { seed: progress(), setup: p => goto(p, '#/') });
add('home-full', { seed: progress({ full: true, supporter: true, guidesAll: true }), setup: p => goto(p, '#/') });
add('home-voice-note', { seed: progress(), voiceNoteSeen: false, setup: async p => {
  await goto(p, '#/', 1600);
  await p.getByTestId('voice-first-note').waitFor({ state: 'visible' });
} });
add('home-support-locked-cards', { seed: progress({ stars40: true }), setup: p => goto(p, '#/') });
add('home-support-dialog', { seed: progress({ stars40: true }), setup: async p => { await goto(p, '#/lesson/k1b-12'); await p.waitForTimeout(400); } });
add('home-support-hinted', { seed: progress({ stars40: true }), setup: async p => { await goto(p, '#/lesson/k1b-12'); await p.getByTestId('support-external').click(); await p.waitForTimeout(300); } });
add('home-support-returned', { seed: progress({ stars40: true }), setup: async p => {
  await goto(p, '#/lesson/k1b-12');
  const el = p.getByTestId('support-external'); const b = await el.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
  await p.waitForTimeout(2200); await p.mouse.up(); await p.waitForTimeout(900);
} });
add('home-parent-gate', { seed: progress(), setup: async p => { await goto(p, '#/'); await p.getByTestId('btn-parent').click(); await p.waitForTimeout(400); } });
add('home-parent-holding', { seed: progress(), hold: true, setup: async p => { await goto(p, '#/'); const b = await p.getByTestId('btn-parent').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(500); } });
add('locked-grade-2', { seed: progress(), setup: p => goto(p, '#/grade/2') });
add('locked-grade-6', { seed: progress(), setup: p => goto(p, '#/grade/6') });
add('settings', { seed: progress(), setup: p => goto(p, '#/settings', 1200) });
add('settings-voice-off-notice', { seed: progress(), settings: { voice: false }, setup: async p => { await goto(p, '#/settings', 900); await p.locator('.r2-settings-listen-btn').click(); await p.waitForTimeout(300); } });
add('settings-left-hand', { seed: progress(), settings: { hand: 'left', zhuyin: false }, setup: p => goto(p, '#/settings', 900) });
add('about', { seed: progress(), setup: p => goto(p, '#/about', 900) });
add('about-toast', { seed: progress(), setup: async p => { await goto(p, '#/about', 900); const l = p.getByTestId('about-link').first(); await l.scrollIntoViewIfNeeded(); await l.click(); await p.waitForTimeout(300); } });
add('parent-empty', { seed: progress(), setup: p => goto(p, '#/parent', 1200) });
add('parent-full', { seed: progress({ full: true, supporter: true, mistakes: true }), setup: async p => { await goto(p, '#/parent', 1500); } });
add('parent-expanded-all', { seed: progress({ full: true, supporter: true, mistakes: true }), setup: async p => {
  await goto(p, '#/parent', 1500);
  await p.evaluate(() => { document.querySelectorAll('[data-testid="parent-lesson"][data-expanded="false"] [data-testid="parent-lesson-toggle"]').forEach(b => b.click()); });
  await p.waitForTimeout(600);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
} });
add('parent-confirm-clear', { seed: progress({ full: true }), setup: async p => { await goto(p, '#/parent', 1200); const b = p.getByTestId('btn-clear-progress'); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(300); } });
add('parent-restore-pending', { seed: progress(), setup: async p => {
  await goto(p, '#/parent', 1200);
  await p.locator('input[type="file"]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(progress({ full: true }))) });
  await p.waitForTimeout(500);
} });
add('parent-restore-error', { seed: progress(), setup: async p => {
  await goto(p, '#/parent', 1200);
  await p.locator('input[type="file"]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('not json') });
  await p.waitForTimeout(500);
} });
add('exam-review', { seed: progress(), setup: p => goto(p, '#/exam-review', 900) });
add('exam-review-custom', { seed: progress(), setup: async p => { await goto(p, '#/exam-review', 900); await p.getByTestId('exam-kind-custom').click(); await p.waitForTimeout(300); } });
// 12/25：總複習寫字（進題、沒寫就交卷的提醒、寫完看結果）
const examWriting = async p => {
  await goto(p, '#/about', 300);
  await p.evaluate(queue => localStorage.setItem('chinesewords-exam-review-session', JSON.stringify({
    publisher: 'kangxuan', grade: 1, term: '上', exam: 'final', range: { from: 0, to: 6 }, seed: 1, round: 1, queue, cursor: 0,
    records: Object.fromEntries(queue.map(char => [char, { char, lessonId: 'k1-00', first: null, best: null, rewrites: 0, done: false }])),
    finished: false, startedAt: '2026-12-25T00:00:00.000Z' })), ['一', '二', '三']);
  await goto(p, '#/exam-review', 700);
  await p.getByTestId('exam-resume').click(); await p.getByTestId('dictation-board').waitFor(); await p.waitForTimeout(500);
};
add('exam-writing', { seed: progress({ guidesAll: true }), setup: examWriting });
add('exam-writing-blank', { seed: progress({ guidesAll: true }), setup: async p => { await examWriting(p); await p.getByTestId('btn-dictation-submit').click(); await p.waitForTimeout(600); } });
add('exam-writing-result', { seed: progress({ guidesAll: true }), setup: async p => {
  await examWriting(p);
  const box = await p.getByTestId('dictation-board').boundingBox();
  await p.mouse.move(box.x + box.width * .1, box.y + box.height * .9); await p.mouse.down();
  await p.mouse.move(box.x + box.width * .3, box.y + box.height * .7, { steps: 4 }); await p.mouse.up();
  await p.getByTestId('btn-dictation-submit').click(); await p.waitForTimeout(600);
} });
add('ui-showcase', { seed: progress(), setup: p => goto(p, '#/ui-showcase') });
// loading / error / not-found
add('loading', { seed: progress(), route: async p => { await p.route('**/content/*.json', async r => { await new Promise(res => setTimeout(res, 8000)); r.continue().catch(() => {}); }); }, setup: async p => { await p.goto(BASE + '#/lesson/k1-01', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900); } });
add('loading-offline', { seed: progress(), offline: true, route: async p => { await p.route('**/content/*.json', async r => { await new Promise(res => setTimeout(res, 8000)); r.abort().catch(() => {}); }); }, setup: async p => { await p.goto(BASE + '#/lesson/k1-01', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900); } });
add('load-error', { seed: progress(), route: async p => { await p.route('**/content/k1-01.json', r => r.abort()); }, setup: p => goto(p, '#/lesson/k1-01', 1500) });
add('char-not-found', { seed: progress(), setup: p => goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('龍') + '/stroke', 900) });
add('quiz-not-found', { seed: unlocked('k1-01'), setup: p => goto(p, '#/lesson/k1-01/quiz/99', 900) });
add('locked-quiz', { seed: progress(), setup: p => goto(p, '#/lesson/k1-01/quiz/0', 900) });
add('locked-story', { seed: progress(), setup: p => goto(p, '#/lesson/k1-01/story', 900) });
// maps: all 19 lessons (empty) + done variants
for (const id of lessonIds) add(`map-${id}`, { seed: progress(), setup: p => goto(p, `#/lesson/${id}`, 800) });
add('map-k1-01-done', { seed: unlocked('k1-01'), setup: p => goto(p, '#/lesson/k1-01', 800) });
add('map-k1b-12-done', { seed: unlocked('k1b-12'), setup: p => goto(p, '#/lesson/k1b-12', 800) });
add('map-locked-notice-clicked', { seed: progress(), setup: async p => { await goto(p, '#/lesson/k1-01', 800); await p.locator('.station-wrap').nth(3).click({ force: true }); await p.waitForTimeout(300); } });
// char flow
add('stroke-animating', { seed: progress(), setup: async p => { await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/stroke', 350); } });
add('stroke-quiz-guide', { seed: progress(), setup: async p => { await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/stroke', 300); await p.waitForFunction(() => document.querySelector('[data-testid="writer-box"]')?.dataset.phase === 'quiz', null, { timeout: 30000 }); await p.waitForTimeout(600); } });
add('stroke-quiz-noguide', { seed: progress({ guidesAll: true }), setup: async p => { await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/stroke', 300); await p.waitForFunction(() => document.querySelector('[data-testid="writer-box"]')?.dataset.phase === 'quiz', null, { timeout: 30000 }); await p.waitForTimeout(400); } });
add('stroke-focus-writing', { seed: progress({ guidesAll: true }), setup: async p => { await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/stroke', 300); await p.waitForFunction(() => document.querySelector('[data-testid="writer-box"]')?.dataset.phase === 'quiz', null, { timeout: 30000 }); await p.getByTestId('btn-rewrite').click(); await p.waitForTimeout(500); } });
add('stroke-mistake-hint', { seed: progress({ guidesAll: true }), setup: async p => { await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/stroke', 300); await writeChar(p, pai, { reversedFirst: true }); await p.waitForTimeout(350); } });
add('stroke-done-celebrate', { seed: progress({ guidesAll: true }), quick: true, setup: async p => { await goto(p, '#/lesson/k1-00/char/' + encodeURIComponent('三') + '/stroke', 300); await writeChar(p, san); await p.waitForTimeout(250); } });
add('stroke-other-readings', { seed: progress({ guidesAll: true }), setup: async p => { await goto(p, '#/lesson/k1-02/char/' + encodeURIComponent('的') + '/stroke', 900); const b = p.locator('.other-readings button'); if (await b.count()) { await b.scrollIntoViewIfNeeded(); await b.click(); } await p.waitForTimeout(300); } });
add('dictation-guide', { seed: progress(), setup: async p => {
  await goto(p, '#/lesson/k1-00/char/' + encodeURIComponent('三') + '/stroke', 300); await writeChar(p, san);
  await p.getByTestId('btn-next').click(); await p.waitForTimeout(800);
} });
// 看板 #963：一筆都沒寫就交卷是提醒畫面（示範再播一次）；寫太少才會看到低分結果
add('dictation-blank-reminder', { seed: progress({ guidesAll: true }), setup: async p => {
  await goto(p, '#/lesson/k1-00/char/' + encodeURIComponent('三') + '/stroke', 300); await writeChar(p, san);
  await p.getByTestId('btn-next').click(); await p.waitForTimeout(600);
  await p.getByTestId('btn-dictation-submit').click(); await p.waitForTimeout(600);
} });
add('dictation-result-again', { seed: progress({ guidesAll: true }), setup: async p => {
  await goto(p, '#/lesson/k1-00/char/' + encodeURIComponent('三') + '/stroke', 300); await writeChar(p, san);
  await p.getByTestId('btn-next').click(); await p.waitForTimeout(600);
  const box = await p.getByTestId('dictation-board').boundingBox();
  await p.mouse.move(box.x + box.width * .1, box.y + box.height * .9); await p.mouse.down();
  await p.mouse.move(box.x + box.width * .3, box.y + box.height * .7, { steps: 4 }); await p.mouse.up();
  await p.getByTestId('btn-dictation-submit').click(); await p.waitForTimeout(600);
} });
add('dictation-result-great', { seed: progress({ guidesAll: true }), quick: true, setup: async p => {
  await goto(p, '#/lesson/k1-00/char/' + encodeURIComponent('三') + '/stroke', 300); await writeChar(p, san);
  await p.getByTestId('btn-next').click(); await p.waitForTimeout(600);
  const board = p.getByTestId('dictation-board'); const box = await board.boundingBox();
  for (const stroke of san.hanziWriter.medians) {
    const pts = stroke.map(([x, y]) => ({ x: box.x + (x / 1024) * box.width, y: box.y + ((900 - y) / 1024) * box.height }));
    await p.mouse.move(pts[0].x, pts[0].y); await p.mouse.down();
    for (const pt of pts.slice(1)) await p.mouse.move(pt.x, pt.y, { steps: 3 });
    await p.mouse.up(); await p.waitForTimeout(80);
  }
  await p.getByTestId('btn-dictation-submit').click(); await p.waitForTimeout(300);
} });
add('word-guide', { seed: progress(), setup: p => goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 900) });
add('word-selected-tile', { seed: progress({ guidesAll: true }), setup: async p => { await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 800); await p.getByTestId('tile').first().click(); await p.waitForTimeout(300); } });
add('word-dragging-tile', { seed: progress({ guidesAll: true }), hold: true, setup: async p => {
  await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 800);
  const t = p.getByTestId('tile').first(); const b = await t.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
  await p.mouse.move(b.x + b.width / 2 + 60, b.y - 80, { steps: 8 }); await p.waitForTimeout(300);
} });
add('word-wrong-hint', { seed: progress({ guidesAll: true }), setup: async p => {
  await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 800);
  const expected = await p.locator('[data-testid="slot"][data-index="0"]').getAttribute('data-expected');
  const wrong = await p.locator(`[data-testid="tile"]:not([data-char="${expected}"])`).first().getAttribute('data-char');
  await clickTile(p, wrong, 0); await clickTile(p, wrong, 0); await p.waitForTimeout(600);
} });
add('word-done-celebrate', { seed: progress({ guidesAll: true }), quick: true, setup: async p => {
  await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 800);
  const slots = p.getByTestId('slot'); const n = await slots.count();
  for (let i = 0; i < n; i++) { const exp = await slots.nth(i).getAttribute('data-expected'); await clickTile(p, exp, i); }
  await p.waitForTimeout(550);
} });
add('sentence-show-guide', { seed: progress(), setup: p => goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/sentence', 900) });
add('sentence-build-guide', { seed: progress(), setup: async p => { await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/sentence', 800); await p.getByTestId('btn-scatter').click(); await p.waitForTimeout(700); } });
add('sentence-build-long', { seed: progress({ guidesAll: true }), setup: async p => { await goto(p, `#/lesson/k1-06/char/${encodeURIComponent(longSentChar.char)}/sentence`, 800); await p.getByTestId('btn-scatter').click(); await p.waitForTimeout(600); } });
add('sentence-done-celebrate', { seed: progress({ guidesAll: true }), quick: true, setup: async p => {
  await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/sentence', 800);
  await p.getByTestId('btn-scatter').click(); await p.waitForTimeout(500);
  const slots = p.getByTestId('slot'); const n = await slots.count();
  for (let i = 0; i < n; i++) { const exp = await slots.nth(i).getAttribute('data-expected'); await clickTile(p, exp, i); }
  await p.waitForTimeout(550);
} });
// quiz
add('quiz-answer-guide', { seed: unlocked('k1-01'), setup: p => goto(p, '#/lesson/k1-01/quiz/0', 1000) });
add('quiz-answer-long', { seed: unlocked('k1-01', { guidesAll: true }), setup: async p => {
  // 走到最長題（ruby 8）：逐題答對直到長題或最後
  await goto(p, '#/lesson/k1-01/quiz/0', 900);
  for (let q = 0; q < 5; q++) {
    const len = await p.locator('.quiz-sentence .ruby-char, .quiz-sentence [class*="ruby"]').count();
    if (len >= 7) break;
    const exp = await p.getByTestId('slot').getAttribute('data-expected');
    await clickTile(p, exp, 0);
    const next = p.getByTestId('btn-next'); if (await next.isEnabled()) await next.click();
    await p.waitForTimeout(500);
  }
} });
add('quiz-wrong', { seed: unlocked('k1-01', { guidesAll: true }), setup: async p => {
  await goto(p, '#/lesson/k1-01/quiz/0', 900);
  const exp = await p.getByTestId('slot').getAttribute('data-expected');
  const wrong = await p.locator(`[data-testid="tile"]:not([data-char="${exp}"])`).first().getAttribute('data-char');
  await dragTile(p, wrong, 0); await p.waitForTimeout(500);
} });
add('quiz-correct-celebrate', { seed: unlocked('k1-01', { guidesAll: true }), quick: true, setup: async p => {
  await goto(p, '#/lesson/k1-01/quiz/0', 900);
  const exp = await p.getByTestId('slot').getAttribute('data-expected');
  await clickTile(p, exp, 0); await p.waitForTimeout(500);
} });
add('quiz-finished', { seed: unlocked('k1-00', { guidesAll: true }), quick: true, setup: async p => {
  await goto(p, '#/lesson/k1-00/quiz/0', 900);
  for (let q = 0; q < 5; q++) {
    const exp = await p.getByTestId('slot').getAttribute('data-expected');
    await clickTile(p, exp, 0);
    await p.getByTestId('btn-next').click(); await p.waitForTimeout(450);
  }
  await p.waitForTimeout(300);
} });
add('quiz-exhausted', { seed: unlocked('k1-00', { guidesAll: true }), setup: async p => {
  await goto(p, '#/lesson/k1-00/quiz/0', 900);
  const exp = await p.getByTestId('slot').getAttribute('data-expected');
  const wrong = await p.locator(`[data-testid="tile"]:not([data-char="${exp}"])`).first().getAttribute('data-char');
  for (let i = 0; i < 5; i++) await dragTile(p, wrong, 0);
  await p.waitForTimeout(600);
} });
// story / complete
add('story-page1-guide', { seed: unlocked('k1-01'), setup: p => goto(p, '#/lesson/k1-01/story', 1000) });
add('story-middle', { seed: unlocked('k1-01', { guidesAll: true }), setup: async p => { await goto(p, '#/lesson/k1-01/story', 900); await p.getByTestId('btn-next-page').click(); await p.waitForTimeout(500); await p.getByTestId('btn-next-page').click(); await p.waitForTimeout(500); } });
add('story-last-celebrate', { seed: unlocked('k1-01', { guidesAll: true }), quick: true, setup: async p => {
  await goto(p, '#/lesson/k1-01/story', 900);
  for (let i = 0; i < 4; i++) { await p.getByTestId('btn-next-page').click(); await p.waitForTimeout(350); }
  await p.waitForTimeout(250);
} });
// 12/25：全站最長的一頁（173 字）分段翻頁：第一段、最後一段
const longStory = async (p, last) => {
  await goto(p, '#/lesson/hanlin-g6-b-l09/story', 900);
  const story = p.getByTestId('story-page');
  for (let n = 0; n < 80 && Number(await story.getAttribute('data-page')) < 4; n++) { await p.getByTestId('btn-next-page').click(); await p.waitForTimeout(60); }
  await p.waitForTimeout(400);
  if (last) for (let n = 0; n < 40 && await p.getByTestId('btn-next-page').count(); n++) { await p.getByTestId('btn-next-page').click(); await p.waitForTimeout(60); }
  await p.waitForTimeout(500);
};
add('story-long-first-part', { seed: unlocked('hanlin-g6-b-l09', { guidesAll: true }), setup: p => longStory(p, false) });
add('story-long-last-part', { seed: unlocked('hanlin-g6-b-l09', { guidesAll: true }), setup: p => longStory(p, true) });
add('complete-trophy', { seed: unlocked('k1-01', { guidesAll: true }), setup: p => goto(p, '#/lesson/k1-01/story/complete', 1000) });
add('complete-last-lesson', { seed: unlocked('k1b-12', { guidesAll: true }), setup: p => goto(p, '#/lesson/k1b-12/story/complete', 1000) });
// global overlays
add('qa-home-pill', { seed: progress(), qa: true, setup: async p => { await p.goto(BASE + '?qa=1#/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900); } });
add('qa-jump-menu-home', { seed: progress(), qa: true, setup: async p => { await p.goto(BASE + '?qa=1#/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900); await p.getByTestId('qa-jump-btn').click(); await p.waitForTimeout(400); } });
add('qa-jump-menu-map', { seed: progress(), qa: true, setup: async p => { await p.goto(BASE + '?qa=1#/lesson/k1-01', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1000); await p.getByTestId('qa-jump-btn').click(); await p.waitForTimeout(400); } });
add('overlay-scrollbar-scrolling', { seed: progress({ full: true }), setup: async p => { await goto(p, '#/parent', 1300); await p.mouse.wheel(0, 900); await p.waitForTimeout(250); } });
add('rest-reminder', { seed: progress(), clock: true, setup: async p => {
  await goto(p, '#/', 900);
  for (let i = 0; i < 14; i++) { await p.keyboard.press('Shift'); await p.clock.runFor(60_000); }
  await p.waitForTimeout(500);
} });
add('orientation-notice', { seed: progress(), viewports: [[844, 390]], setup: p => goto(p, '#/', 900) });
add('orientation-quiz', { seed: unlocked('k1-01'), viewports: [[844, 390]], setup: p => goto(p, '#/lesson/k1-01/quiz/0', 1000) });


add('home-voice-note-details-open', { seed: progress(), voiceNoteSeen: false, setup: async p => { await goto(p, '#/', 1600); await p.locator('.home-voice-note summary').click(); await p.waitForTimeout(400); } });
add('parent-restore-success', { seed: progress(), setup: async p => { await goto(p, '#/parent', 1200); await p.locator('input[type="file"]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(progress({ full: true }))) }); await p.waitForTimeout(400); await p.getByRole('button', { name: '確認匯入' }).click(); await p.waitForTimeout(600); } });
add('parent-lesson-unavailable', { seed: progress({ mistakes: true, full: true }), route: async p => { await p.route('**/content/k1-01.json', r => r.abort()); }, setup: p => goto(p, '#/parent', 1800) });
add('load-error-offline', { seed: progress(), offline: true, route: async p => { await p.route('**/content/k1-01.json', r => r.abort()); }, setup: p => goto(p, '#/lesson/k1-01', 1500) });
add('companion-speaking', { seed: progress(), setup: async p => { await goto(p, '#/', 900); await p.locator('.companion-btn').nth(1).click(); await p.waitForTimeout(400); } });
add('parent-gate-holding', { seed: progress(), hold: true, setup: async p => { await goto(p, '#/'); await p.getByTestId('btn-parent').click(); await p.waitForTimeout(400); const b = await p.getByTestId('btn-parent-hold-modal').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(600); } });
add('about-holding-link', { seed: progress(), hold: true, setup: async p => { await goto(p, '#/about', 900); const l = p.getByTestId('about-link').first(); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(600); } });
add('word-shake', { seed: progress({ guidesAll: true }), quick: true, setup: async p => { await goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 800); const exp = await p.locator('[data-testid="slot"][data-index="0"]').getAttribute('data-expected'); const wrong = await p.locator(`[data-testid="tile"]:not([data-char="${exp}"])`).first().getAttribute('data-char'); await clickTile(p, wrong, 0); await p.waitForTimeout(80); } });
add('dictation-drawing', { seed: progress({ guidesAll: true }), hold: true, setup: async p => { await goto(p, '#/lesson/k1-00/char/' + encodeURIComponent('三') + '/stroke', 300); await writeChar(p, san); await p.getByTestId('btn-next').click(); await p.waitForTimeout(600); const box = await p.getByTestId('dictation-board').boundingBox(); await p.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3); await p.mouse.down(); await p.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.3, { steps: 6 }); await p.waitForTimeout(250); } });
add('word-zhuyin-off-left-hand', { seed: progress({ guidesAll: true }), settings: { zhuyin: false, hand: 'left' }, setup: p => goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 800) });
add('word-guide-reduced-motion', { seed: progress(), reducedMotion: true, setup: p => goto(p, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 900) });
add('qa-jump-menu-scrolled', { seed: progress(), qa: true, setup: async p => { await p.goto(BASE + '?qa=1#/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900); await p.getByTestId('qa-jump-btn').click(); await p.waitForTimeout(300); await p.evaluate(() => { const m = document.querySelector('[data-testid="qa-jump-menu"]'); if (m) m.scrollTop = m.scrollHeight; }); await p.waitForTimeout(300); } });

// ---------- runner ----------
const VIEWPORTS = [[360, 640], [390, 844], [1280, 800]];
const browser = await chromium.launch({
  executablePath: process.env.AUDIT_EXECUTABLE || undefined,
});
const allStates = S.filter(s => !FILTER || s.name.includes(FILTER));
// 看板 #808：AUDIT_SHARD=i/n 依狀態序號分片，全部片聯集=全量，缺片由彙總端判定 FAIL。
const shardMatch = /^(\d+)\/(\d+)$/.exec(process.env.AUDIT_SHARD || '');
const states = shardMatch
  ? allStates.filter((_, i) => i % Number(shardMatch[2]) === Number(shardMatch[1]) - 1)
  : allStates;
console.log(`states=${states.length}`);

async function newSeededPage(st, vp) {
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, hasTouch: true, reducedMotion: st.reducedMotion ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  // window.confirm（離開測驗）是原生 modal，保留；稽核自動取消。
  page.on('dialog', d => d.dismiss().catch(() => {}));
  await page.route(/\.(mp3|wav|b64)(\?|$)|facebook\.com|github\.com/, r => r.abort().catch(() => {}));
  if (st.clock) await page.clock.install();
  if (st.offline) await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { value: false }));
  const seed = st.seed, settings = st.settings || {}, qa = !!st.qa, vns = st.voiceNoteSeen !== false;
  await page.addInitScript(({ seed, settings, qa, vns }) => {
    const k = qa ? '-qa' : '';
    localStorage.setItem('chinesewords-progress' + k, JSON.stringify(seed));
    localStorage.setItem('chinesewords-settings' + k, JSON.stringify({ version: 1, zhuyin: true, voice: true, speed: 'mid', volume: 'loud', hand: 'right', strokeSpeed: 'mid', ...settings }));
    if (vns) localStorage.setItem('chinesewords-voice-note-seen' + k, '1');
    localStorage.removeItem('chinesewords-rest-shown' + k);
  }, { seed, settings, qa, vns });
  // 語音提示只在「無錄音＋無台灣語音」出現；common 語音齊全後合法不跳，
  // 稽核攔截 common index 模擬無錄音情境，才能量到提示與點外消失（不放寬判定）。
  if (!vns) {
    await page.route(/voice\/common\/index\.json/, r => r.fulfill({
      json: { version: 'audit', files: {}, warm: [] },
    }));
    await page.addInitScript(() => {
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: Object.assign(new EventTarget(), { getVoices: () => [], cancel() {}, speak() {} }),
      });
    });
  }
  if (st.route) await st.route(page);
  return { ctx, page };
}

async function runState(st, vp) {
  const name = `${st.name}-${vp[0]}x${vp[1]}`;
  const { ctx, page } = await newSeededPage(st, vp);
  let error = '';
  try { await st.setup(page); } catch (e) { error = String(e).slice(0, 300); }
  await settle(page);
  if (SHOTS) {
    try { await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } catch (e) { error += ' shot:' + String(e).slice(0, 120); }
  }
  let data = null;
  try { data = await page.evaluate(measureInPage); } catch (e) { error += ' measure:' + String(e).slice(0, 200); }
  if (st.hold) { try { await page.mouse.up(); } catch {} }
  await ctx.close();
  const findings = (data?.findings || []).map(f => ({ state: st.name, viewport: vp.join('x'), ...f }));
  console.log(`${name} findings=${findings.length} click=${data?.checked.clickables}/${data?.counts.clickables} text=${data?.checked.texts}/${data?.counts.texts} ${error ? 'ERR ' + error.slice(0, 140) : ''}`);
  return { state: st.name, viewport: vp.join('x'), error, ...data, findings };
}

// 三個 worker 平行跑不同狀態（CI 時間考量）；每 run 獨立 context。
const jobs = states.flatMap(st => (st.viewports || VIEWPORTS).map(vp => ({ st, vp })));
const results = new Array(jobs.length);
let cursor = 0;
await Promise.all(Array.from({ length: process.env.CI === 'true' ? 2 : 3 }, async () => {
  while (cursor < jobs.length) {
    const i = cursor++;
    results[i] = await runState(jobs[i].st, jobs[i].vp);
  }
}));

// ---------- overlay 點外消失互動檢查 ----------
const dismissalChecks = [];
async function check(name, vp, st, fn) {
  const { ctx, page } = await newSeededPage(st, vp);
  let pass = false, detail = '';
  try { detail = await fn(page) || ''; pass = true; }
  catch (e) { detail = String(e).slice(0, 300); }
  dismissalChecks.push({ name, viewport: vp.join('x'), pass, detail });
  console.log(`dismiss ${name}-${vp[0]}x${vp[1]} ${pass ? 'PASS' : 'FAIL'} ${detail}`);
  await ctx.close();
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
// 固定 sleep 後斷言在 CI 負載下會競態（overlay 動畫/圖片載入未完）：
// 改輪詢等到條件成立（上限 5 秒），真的沒消失仍失敗，不放寬。
const eventually = async (page, fn, msg) => {
  const deadline = Date.now() + 5000;
  for (;;) {
    if (await fn()) return;
    if (Date.now() > deadline) throw new Error(msg);
    await page.waitForTimeout(100);
  }
};
const cornerClick = page => page.mouse.click(6, 6);

for (const vp of [[360, 640], [1280, 800]]) {
  await check('support-dialog-backdrop', vp, { seed: progress({ stars40: true }) }, async page => {
    await goto(page, '#/lesson/k1b-12', 700);
    await eventually(page, async () => await page.locator('dialog[open]').count() === 1, 'support dialog 未開');
    await cornerClick(page);
    await eventually(page, async () => await page.locator('dialog[open]').count() === 0, '點 backdrop 後 dialog 未關');
    await page.getByTestId('btn-settings').click();
    await eventually(page, async () => page.url().includes('#/settings'), '關閉後底下設定鈕不可操作');
    return 'backdrop 關閉＋底下可操作';
  });
  await check('parent-gate-backdrop', vp, { seed: progress() }, async page => {
    await goto(page, '#/', 800);
    await page.getByTestId('btn-parent').click(); await page.waitForTimeout(400);
    await eventually(page, async () => await page.locator('dialog[open]').count() === 1, 'parent gate 未開');
    await cornerClick(page);
    await eventually(page, async () => await page.locator('dialog[open]').count() === 0, '點 backdrop 後未關');
    await page.getByTestId('btn-settings').click();
    await eventually(page, async () => page.url().includes('#/settings'), '關閉後底下不可操作');
    return 'backdrop 關閉＋底下可操作';
  });
  await check('qa-menu-outside', vp, { seed: progress(), qa: true }, async page => {
    await page.goto(BASE + '?qa=1#/', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(900);
    await page.getByTestId('qa-jump-btn').click(); await page.waitForTimeout(350);
    await eventually(page, async () => await page.getByTestId('qa-jump-menu').count() === 1, 'QA 選單未開');
    await page.mouse.click(vp[0] - 8, 90);
    await eventually(page, async () => await page.getByTestId('qa-jump-menu').count() === 0, '點外後 QA 選單未關');
    assert(!page.url().includes('#/settings'), '點外誤觸底下');
    await page.getByTestId('btn-settings').click();
    await eventually(page, async () => page.url().includes('#/settings'), '關閉後底下不可操作');
    return '點外關閉不誤觸＋底下可操作';
  });
  await check('rest-reminder-outside', vp, { seed: progress(), clock: true }, async page => {
    await goto(page, '#/', 900);
    for (let i = 0; i < 14; i++) { await page.keyboard.press('Shift'); await page.clock.runFor(60_000); }
    await page.waitForTimeout(500);
    await eventually(page, async () => await page.getByTestId('rest-reminder').count() === 1, '休息提醒未出現');
    await page.mouse.click(vp[0] - 8, 90);
    await eventually(page, async () => await page.getByTestId('rest-reminder').count() === 0, '點外後休息提醒未消失');
    await page.getByTestId('btn-settings').click();
    await eventually(page, async () => page.url().includes('#/settings'), '消失後底下不可操作');
    return '點外消失＋底下可操作';
  });
}
await check('toast-click-through', [360, 640], { seed: progress() }, async page => {
  await goto(page, '#/about', 900);
  const link = page.getByTestId('about-link').first();
  await link.scrollIntoViewIfNeeded(); await link.click(); await page.waitForTimeout(300);
  await eventually(page, async () => await page.locator('.toast').count() === 1, 'toast 未出現');
  const pe = await page.locator('.toast').evaluate(el => getComputedStyle(el).pointerEvents);
  assert(pe === 'none', `toast pointer-events=${pe}`);
  await page.locator('.r1-about-confirm').click();
  await eventually(page, async () => !page.url().includes('#/about'), 'toast 擋住確認鈕');
  return 'toast pointer-events:none，確認鈕可按';
});
await check('voice-note-outside', [360, 640], { seed: progress(), voiceNoteSeen: false }, async page => {
  await page.addInitScript(() => {
    document.addEventListener('pointerdown', () => {
      document.documentElement.dataset.qaVoiceNoteAtPointerDown =
        String(Boolean(document.querySelector('[data-testid="voice-first-note"]')));
    }, true);
  });
  await goto(page, '#/', 1700);
  await eventually(page, async () => await page.getByTestId('voice-first-note').count() === 1, '語音提示未出現');
  const card = page.getByTestId('lesson-card').first();
  await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(250);
  const box = await card.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  assert(await page.locator('html').getAttribute('data-qa-voice-note-at-pointer-down') === 'true',
    '第一次點擊時語音提示必須仍在畫面');
  await eventually(page, async () => await page.getByTestId('voice-first-note').count() === 0, '點外後語音提示未消失');
  assert(!page.url().includes('#/lesson/'), '點外誤觸底下課卡');
  await card.click();
  await eventually(page, async () => page.url().includes('#/lesson/'), '消失後底下課卡不可操作');
  return '點外消失不誤觸＋底下可操作';
});
await check('parent-confirm-outside', [360, 640], { seed: progress({ full: true }) }, async page => {
  await goto(page, '#/parent', 1200);
  const btn = page.getByTestId('btn-clear-progress');
  await btn.scrollIntoViewIfNeeded(); await btn.click(); await page.waitForTimeout(350);
  await eventually(page, async () => await page.locator('.parent-confirm').count() === 1, '清除確認未出現');
  await page.mouse.click(180, 60);
  await eventually(page, async () => await page.locator('.parent-confirm').count() === 0, '點外後確認框未取消');
  assert(page.url().includes('#/parent'), '點外誤觸離開家長頁');
  assert(await page.getByTestId('btn-clear-progress').count() === 1, '取消後清除鈕未回來');
  return '點外取消不誤觸';
});
await check('locked-panel-outside', [360, 640], { seed: progress() }, async page => {
  await goto(page, '#/lesson/k1-01/quiz/0', 900);
  await eventually(page, async () => await page.getByTestId('locked-quiz-panel').count() === 1, '鎖定面板未出現');
  await page.mouse.click(180, 60);
  await eventually(page, async () => page.url().includes('#/lesson/k1-01') && !page.url().includes('/quiz/'), '點外未回地圖');
  return '點外回地圖';
});
await check('orientation-forced-retained', [844, 390], { seed: progress() }, async page => {
  await goto(page, '#/', 900);
  await eventually(page, async () => await page.getByTestId('orientation-notice').count() === 1, '橫向提示未出現');
  await cornerClick(page); await page.waitForTimeout(350);
  assert(await page.getByTestId('orientation-notice').count() === 1, '強制橫向提示被點外關掉');
  return '強制對話保留（轉直才消失）';
});
await check('gesture-guide-dismiss', [360, 640], { seed: progress() }, async page => {
  await goto(page, '#/lesson/k1-01/char/' + encodeURIComponent('拍') + '/word', 900);
  await eventually(page, async () => await page.getByTestId('gesture-guide').count() >= 1, '引導未出現');
  const pe = await page.getByTestId('gesture-guide').first().evaluate(el => getComputedStyle(el).pointerEvents);
  assert(pe === 'none', `引導 pointer-events=${pe}`);
  await page.getByTestId('tile').first().click();
  await eventually(page, async () => await page.getByTestId('gesture-guide').count() === 0, '操作後引導未消失');
  return '引導不攔點擊、操作即消失';
});
await check('star-burst-transient', [360, 640], { seed: unlocked('k1-01', { guidesAll: true }) }, async page => {
  await goto(page, '#/lesson/k1-01/quiz/0', 900);
  const exp = await page.getByTestId('slot').getAttribute('data-expected');
  await clickTile(page, exp, 0); await page.waitForTimeout(250);
  const burst = page.getByTestId('star-burst');
  if (await burst.count()) {
    const style = await burst.evaluate(el => ({ pe: getComputedStyle(el).pointerEvents, overflow: getComputedStyle(el).overflow }));
    assert(style.pe === 'none' && style.overflow === 'hidden', `StarBurst style=${JSON.stringify(style)}`);
  }
  await page.waitForTimeout(1300);
  assert(await page.getByTestId('star-burst').count() === 0, 'StarBurst 未自動消失');
  return 'StarBurst pointer-events:none＋裁切＋自動消失';
});

await browser.close();

const allFindings = results.flatMap(r => r.findings || []);
const overlayVerified = dismissalChecks.every(c => c.pass);
// 逐 overlay 豁免：哪個 overlay 的點外檢查失敗，只取消它的豁免，
// 不連坐其他 overlay（真擋點數才反映實際擋點；檢查失敗仍紅燈）。
const checksPass = name => dismissalChecks.filter(c => c.name === name).every(c => c.pass);
const overlayVerifiedBy = {
  'qa-jump-menu': checksPass('qa-menu-outside'),
  'qa-jump-btn': checksPass('qa-menu-outside'),
  'rest-reminder': checksPass('rest-reminder-outside'),
  toast: checksPass('toast-click-through'),
};
const { real, exemptByReason, exempt } = classifyFindings(allFindings, { overlayVerified: overlayVerifiedBy });
const tot = results.reduce((a, r) => ({
  click: a.click + (r.checked?.clickables || 0),
  clickTotal: a.clickTotal + (r.counts?.clickables || 0),
  text: a.text + (r.checked?.texts || 0),
  textTotal: a.textTotal + (r.counts?.texts || 0),
  decor: a.decor + (r.counts?.decor || 0),
  pairs: a.pairs + (r.counts?.pairs || 0),
  overflow: a.overflow + (r.counts?.overflowChecks || 0),
  errors: a.errors + (r.error ? 1 : 0),
}), { click: 0, clickTotal: 0, text: 0, textTotal: 0, decor: 0, pairs: 0, overflow: 0, errors: 0 });
const summary = {
  states: states.length, runs: results.length,
  checkedClickables: tot.click, totalClickables: tot.clickTotal,
  checkedTexts: tot.text, totalTexts: tot.textTotal,
  decor: tot.decor, pairs: tot.pairs, overflowChecks: tot.overflow,
  findings: allFindings.length, realBlockers: real.length, exempt, exemptByReason,
  dismissalChecks: dismissalChecks.length,
  dismissalPassed: dismissalChecks.filter(c => c.pass).length,
  errors: tot.errors,
};
writeFileSync(join(OUT, 'findings.json'), JSON.stringify({ summary, dismissalChecks, real, results }, null, 1));
console.log('TOTAL', JSON.stringify(summary));
for (const f of real.slice(0, 80)) {
  console.log(`REAL ${f.state} ${f.viewport} [${f.kind}/${f.reason}] ${f.victim} <- ${f.blocker} ${JSON.stringify(f.evidence)}`);
}
if (real.length > 80) console.log(`... and ${real.length - 80} more real blockers (see findings.json)`);
process.exit(real.length || !overlayVerified || tot.errors ? 1 : 0);

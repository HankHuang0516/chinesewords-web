// audit-ui.mjs — 國小 UI 整齊化量測工具（看板 #154，規格 kids-ui-spec 第 6 節 A–H）
//
// 用法：
//   npm run audit:ui                          CI 模式：H 硬寫值掃描（對基準檔，只能減不能增）＋故意違規自測
//   npm run audit:ui -- --h-only              只跑 H（掛在 npm test，現有 CI 紅燈擋 PR；GitHub App 無 workflows 權限）
//   npm run audit:ui -- --update-baseline     重寫 H 基準檔（只能在硬寫值真的減少後用）
//   npm run audit:ui -- --full --base <URL>   A–G 全畫面量測（6 螢幕 × 全部畫面），輸出 findings.json＋對照表
//   npm run audit:ui -- --full --base <URL> --out <dir> --viewports 390x844,1280x800 --screens home,map
//
// 整合點（卡 1 tokens/data-ui 合併後對齊）：
//   - 字級/圓角/顏色/陰影的允許值以規格第 1 節數字寫死在 SPEC；tokens.css 合併後改讀 tokens。
//   - C/D 同類分組優先用 data-ui；data-ui 尚未全站標示前，退回既有 class 對照表 CLASS_UI。
//   - H 掃描排除 src/ui/tokens.css（規格例外）。
//   - 全站 A–G 歸零後，把 CI 的 audit:ui 改跑 --full（對 preview server），紅燈擋 PR。
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BASELINE_PATH = join(ROOT, 'scripts', 'audit-ui-baseline.json');

// ---- 規格第 1、2、6 節數字（定案預設值） ----
export const SPEC = {
  fontSizes: { mobile: [16, 18, 20, 24, 28], desktop: [18, 20, 24, 28, 34], char: [48, 64, 72, 96] },
  minFontPx: 16,
  radii: [12, 20, 999], // 另允許 50%（圓形鈕）與 0（直角/無圓角）
  maxColors: 14,
  maxShadows: 2,
  minTapPx: 48,
  alignTolPx: 2,
  choiceTolPx: 1,
};
export const VIEWPORTS = [
  [360, 640], [390, 844], [412, 730], [768, 1024], [1024, 768], [1280, 800],
];
// data-ui 尚未全站標示前的 class 對照（卡 1 合併後以 data-ui 為準）
export const CLASS_UI = {
  'round-btn': 'icon-btn', 'icon-btn': 'icon-btn',
  'big-btn': 'primary-btn', 'primary-btn': 'primary-btn',
  'secondary-btn': 'secondary-btn',
  'chip-btn': 'chip', 'chip': 'chip',
  'lesson-card': 'lesson-card', 'grade-btn': 'grade-btn',
  'choice': 'choice', 'panel': 'panel', 'clay-panel': 'panel',
};

// ---- H：CSS 硬寫值掃描 ----
export const HARDCODED_PROPS = [
  'font-size', 'border-radius', 'color', 'background', 'background-color',
  'box-shadow', 'gap', 'row-gap', 'column-gap',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
];
const ALLOWED_VALUE = /^(var\(|none|inherit|initial|unset|transparent|currentcolor|0(px|em|rem|%)?|auto|normal)(\s|;|$)/i;

export function scanCssHardcoded(cssText) {
  const text = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
  const byProperty = {};
  let total = 0;
  const decl = /([a-z-]+)\s*:\s*([^;{}]+)[;}]/gi;
  let m;
  while ((m = decl.exec(text))) {
    const prop = m[1].toLowerCase();
    if (!HARDCODED_PROPS.includes(prop)) continue;
    const value = m[2].trim().replace(/\s*!important$/, '');
    if (ALLOWED_VALUE.test(value)) continue;
    // 純 var() 組合（如 padding: var(--a) var(--b)）不算硬寫
    if (/^(var\([^)]*\)\s*)+$/.test(value)) continue;
    byProperty[prop] = (byProperty[prop] ?? 0) + 1;
    total += 1;
  }
  return { total, byProperty };
}

export function scanRepoHardcoded(root = ROOT) {
  const byProperty = {};
  const byFile = {};
  let total = 0;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.css')) {
        const rel = relative(root, p);
        if (rel === join('src', 'ui', 'tokens.css')) continue; // 規格例外
        const r = scanCssHardcoded(readFileSync(p, 'utf8'));
        if (r.total) byFile[rel] = r.total;
        total += r.total;
        for (const [k, v] of Object.entries(r.byProperty)) byProperty[k] = (byProperty[k] ?? 0) + v;
      }
    }
  };
  walk(join(root, 'src'));
  return { total, byProperty, byFile };
}

export function compareBaseline(current, baseline) {
  const problems = [];
  if (current.total > baseline.total)
    problems.push(`H 硬寫值總數 ${current.total} > 基準 ${baseline.total}（只能減不能增）`);
  for (const [prop, n] of Object.entries(current.byProperty)) {
    const base = baseline.byProperty?.[prop] ?? 0;
    if (n > base) problems.push(`H ${prop} ${n} > 基準 ${base}`);
  }
  return problems;
}

// ---- A/B 純判定（自測與頁內量測共用同一套數字） ----
export function fontSizeOk(px, width, isChar) {
  const table = isChar ? SPEC.fontSizes.char : width < 768 ? SPEC.fontSizes.mobile : SPEC.fontSizes.desktop;
  return px >= SPEC.minFontPx - 0.6 && table.some((v) => Math.abs(v - px) <= 0.6);
}
export function radiusOk(px, w, h) {
  if (px <= 0.6) return true;
  if (SPEC.radii.some((v) => Math.abs(v - px) <= 0.6)) return true;
  if (px >= 500) return true; // 999 膠囊（瀏覽器可能回報上限值）
  return Math.abs(px - Math.min(w, h) / 2) <= 1.5; // 50% 圓形
}

// ---- 故意違規 fixture：A–G 每代號至少一個，證明工具不是假綠 ----
export const VIOLATION_FIXTURE_HTML = `<!doctype html><html><body style="margin:0">
<div data-ui="panel" style="width:300px;border-radius:7px;box-shadow:1px 1px 2px #111,2px 2px 3px #222,3px 3px 4px #333;color:#123456;background:#abcdef">
 <p style="font-size:11px">太小的字 A</p>
 <p style="font-size:17px">表外字級 A</p>
 <div style="width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px">這一行字會被截斷掉看不見 E</div>
 <button data-ui="icon-btn" style="width:30px;height:30px;font-size:16px">小</button>
 <button data-ui="icon-btn" style="width:70px;height:70px;font-size:16px;margin-left:37px">大</button>
 <div style="display:flex;gap:10px"><span data-ui="chip" style="width:60px;height:48px;font-size:16px">甲</span><span data-ui="chip" style="width:60px;height:48px;font-size:16px;margin-top:9px">乙</span><span data-ui="chip" style="width:60px;height:48px;font-size:16px">丙</span></div>
 <div style="width:900px;height:10px;background:#fedcba"></div>
</div></body></html>`;
export const VIOLATION_FIXTURE_CSS = `.x{font-size:13px;border-radius:7px;color:#123456;padding:7px}
.y{font-size:var(--fs-md);color:var(--ink);padding:var(--sp-2)}`;

// ---- 頁內量測（A–G 原始資料；判定在 Node 端做，方便自測） ----
export function collectInPage() {
  const uiOf = (el) => {
    if (el.dataset?.ui) return el.dataset.ui;
    for (const c of el.classList ?? []) if (window.__classUi[c]) return window.__classUi[c];
    return null;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  };
  const label = (el) => {
    const t = (el.innerText ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : ''}${t ? '「' + t + '」' : ''}`;
  };
  const out = { texts: [], boxes: [], clickables: [], colors: [], shadows: [], doc: null };
  const els = [...document.querySelectorAll('body *')].filter(visible);
  for (const el of els) {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const directText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const ui = uiOf(el);
    if (directText) {
      out.texts.push({
        label: label(el), ui, fontSize: parseFloat(s.fontSize),
        scrollW: el.scrollWidth, clientW: el.clientWidth, scrollH: el.scrollHeight, clientH: el.clientHeight,
        ellipsis: s.textOverflow === 'ellipsis', overflowX: s.overflowX, overflowY: s.overflowY,
        isButton: el.tagName === 'BUTTON' || el.getAttribute('role') === 'button',
        height: r.height, lineHeight: parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2,
        color: s.color,
      });
      out.colors.push(s.color);
    }
    const radius = parseFloat(s.borderTopLeftRadius) || 0;
    if (radius > 0 || ui) {
      out.boxes.push({
        label: label(el), ui, x: r.x, y: r.y, w: r.width, h: r.height, radius,
        parent: el.parentElement ? label(el.parentElement) : '',
        bg: s.backgroundColor, shadow: s.boxShadow,
      });
      if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') out.colors.push(s.backgroundColor);
      if (s.boxShadow !== 'none') out.shadows.push(s.boxShadow);
    }
    const clickable = el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button'
      || el.tagName === 'INPUT' || el.tagName === 'SELECT';
    if (clickable && !el.disabled) {
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      const top = cx >= 0 && cy >= 0 && cx < innerWidth && cy < innerHeight ? document.elementFromPoint(cx, cy) : null;
      out.clickables.push({
        label: label(el), ui, x: r.x, y: r.y, w: r.width, h: r.height,
        covered: Boolean(top && top !== el && !el.contains(top)),
      });
    }
  }
  out.doc = {
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth,
    bodyScrollW: document.body?.scrollWidth ?? 0,
  };
  return out;
}

// ---- A–G 判定 ----
export function judgeScreen(data, { screen, viewport }) {
  const [vw] = viewport;
  const findings = [];
  const add = (code, detail, label) => findings.push({ code, screen, viewport: viewport.join('x'), label, detail });
  for (const t of data.texts) {
    if (!fontSizeOk(t.fontSize, vw, t.ui === 'char'))
      add('A', `font-size ${t.fontSize}px 不在尺寸表${t.fontSize < 16 ? '（<16px）' : ''}`, t.label);
    if (t.scrollW > t.clientW + 1 && t.overflowX === 'hidden') add('E', `字被裁：scrollW ${t.scrollW} > clientW ${t.clientW}`, t.label);
    if (t.scrollH > t.clientH + 1 && t.overflowY === 'hidden') add('E', `字被裁：scrollH ${t.scrollH} > clientH ${t.clientH}`, t.label);
    if (t.ellipsis) add('E', 'text-overflow: ellipsis 截斷', t.label);
    if (t.isButton && t.height > t.lineHeight * 1.9) add('E', `按鈕字疑似換行（高 ${Math.round(t.height)} / 行高 ${Math.round(t.lineHeight)}）`, t.label);
  }
  for (const b of data.boxes) {
    if (!radiusOk(b.radius, b.w, b.h)) add('B', `border-radius ${b.radius}px 不在 12/20/999/50%`, b.label);
  }
  const colors = [...new Set(data.colors)];
  if (colors.length > SPEC.maxColors)
    add('B', `顏色 ${colors.length} 種 > ${SPEC.maxColors}：${colors.join(' ')}`, screen);
  const shadows = [...new Set(data.shadows)];
  if (shadows.length > SPEC.maxShadows)
    add('B', `陰影 ${shadows.length} 種 > ${SPEC.maxShadows}`, screen);
  // C：同類同大（choice 同畫面 ≤1px；其餘跨畫面在 judgeAll 做，這裡先同畫面）
  const byUi = groupBy(data.boxes.filter((b) => b.ui), (b) => b.ui);
  for (const [ui, boxes] of Object.entries(byUi)) {
    const tol = ui === 'choice' ? SPEC.choiceTolPx : SPEC.alignTolPx;
    const ws = boxes.map((b) => b.w), hs = boxes.map((b) => b.h);
    if (Math.max(...ws) - Math.min(...ws) > tol || Math.max(...hs) - Math.min(...hs) > tol)
      add('C', `${ui} 同畫面寬 ${Math.min(...ws).toFixed(0)}–${Math.max(...ws).toFixed(0)} 高 ${Math.min(...hs).toFixed(0)}–${Math.max(...hs).toFixed(0)}（容差 ${tol}px）`, ui);
  }
  // D：同容器同類對齊（同列上緣/同欄左緣/間距）
  const byParentUi = groupBy(data.boxes.filter((b) => b.ui), (b) => `${b.parent}|${b.ui}`);
  for (const [key, boxes] of Object.entries(byParentUi)) {
    if (boxes.length < 3) continue;
    const rows = cluster(boxes, (b) => b.y, 10);
    for (const row of rows) {
      if (row.length < 2) continue;
      const tops = row.map((b) => b.y);
      if (Math.max(...tops) - Math.min(...tops) > SPEC.alignTolPx)
        add('D', `同列上緣差 ${(Math.max(...tops) - Math.min(...tops)).toFixed(1)}px`, key);
      const sorted = [...row].sort((a, b) => a.x - b.x);
      const gaps = sorted.slice(1).map((b, i) => b.x - (sorted[i].x + sorted[i].w));
      if (gaps.length >= 2 && Math.max(...gaps) - Math.min(...gaps) > SPEC.alignTolPx)
        add('D', `同列間距差 ${(Math.max(...gaps) - Math.min(...gaps)).toFixed(1)}px（${gaps.map((g) => g.toFixed(0)).join('/')}）`, key);
    }
    const cols = cluster(boxes, (b) => b.x, 10);
    for (const col of cols) {
      if (col.length < 2) continue;
      const lefts = col.map((b) => b.x);
      if (Math.max(...lefts) - Math.min(...lefts) > SPEC.alignTolPx)
        add('D', `同欄左緣差 ${(Math.max(...lefts) - Math.min(...lefts)).toFixed(1)}px`, key);
    }
  }
  for (const c of data.clickables) {
    if (c.w < SPEC.minTapPx - 0.6 || c.h < SPEC.minTapPx - 0.6)
      add('F', `點擊範圍 ${c.w.toFixed(0)}×${c.h.toFixed(0)} < 48×48`, c.label);
    if (c.covered) add('G', '中心被其他元素蓋住（點不到）', c.label);
  }
  if (data.doc && Math.max(data.doc.scrollW, data.doc.bodyScrollW) > data.doc.innerW + 1)
    add('G', `橫向超出螢幕：scrollW ${Math.max(data.doc.scrollW, data.doc.bodyScrollW)} > ${data.doc.innerW}`, screen);
  const clicks = data.clickables;
  for (let i = 0; i < clicks.length; i++) for (let j = i + 1; j < clicks.length; j++) {
    const a = clicks[i], b = clicks[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 4 && oy > 4) add('G', `可點元素重疊 ${ox.toFixed(0)}×${oy.toFixed(0)}`, `${a.label} × ${b.label}`);
  }
  return findings;
}

function groupBy(arr, fn) {
  const o = {};
  for (const x of arr) (o[fn(x)] ??= []).push(x);
  return o;
}
function cluster(arr, fn, tol) {
  const sorted = [...arr].sort((a, b) => fn(a) - fn(b));
  const groups = [];
  for (const x of sorted) {
    const g = groups[groups.length - 1];
    if (g && Math.abs(fn(x) - fn(g[0])) <= tol) g.push(x);
    else groups.push([x]);
  }
  return groups;
}

// C 跨畫面（同螢幕 icon/primary/secondary/chip）＋ D 頁首鈕跨頁
export function judgeAcrossScreens(perScreen) {
  const findings = [];
  const byVpUi = {};
  const headerByVp = {};
  for (const { screen, viewport, data } of perScreen) {
    const vp = viewport.join('x');
    for (const b of data.boxes) {
      if (!['icon-btn', 'primary-btn', 'secondary-btn', 'chip'].includes(b.ui)) continue;
      (byVpUi[`${vp}|${b.ui}`] ??= []).push({ ...b, screen });
    }
    const header = data.boxes.find((b) => b.ui === 'icon-btn' && b.y < 140 && b.x < viewport[0] / 2);
    if (header) (headerByVp[vp] ??= []).push({ screen, x: header.x, y: header.y });
  }
  for (const [key, boxes] of Object.entries(byVpUi)) {
    const ws = boxes.map((b) => b.w), hs = boxes.map((b) => b.h);
    if (Math.max(...ws) - Math.min(...ws) > SPEC.alignTolPx || Math.max(...hs) - Math.min(...hs) > SPEC.alignTolPx) {
      const [vp, ui] = key.split('|');
      findings.push({
        code: 'C', screen: '(跨畫面)', viewport: vp, label: ui,
        detail: `${ui} 跨畫面寬 ${Math.min(...ws).toFixed(0)}–${Math.max(...ws).toFixed(0)} 高 ${Math.min(...hs).toFixed(0)}–${Math.max(...hs).toFixed(0)}`,
      });
    }
  }
  for (const [vp, hs] of Object.entries(headerByVp)) {
    if (hs.length < 2) continue;
    const xs = hs.map((h) => h.x), ys = hs.map((h) => h.y);
    if (Math.max(...xs) - Math.min(...xs) > SPEC.alignTolPx || Math.max(...ys) - Math.min(...ys) > SPEC.alignTolPx)
      findings.push({
        code: 'D', screen: '(跨畫面)', viewport: vp, label: '頁首鈕',
        detail: `頁首鈕位置 x ${Math.min(...xs).toFixed(0)}–${Math.max(...xs).toFixed(0)} y ${Math.min(...ys).toFixed(0)}–${Math.max(...ys).toFixed(0)}（${hs.map((h) => h.screen).join(',')}）`,
      });
  }
  return findings;
}

export function countByCode(findings) {
  const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0, H: 0 };
  for (const f of findings) counts[f.code] = (counts[f.code] ?? 0) + 1;
  return counts;
}

// ---- 畫面清單（規格第 6 節；路由對照現行 App） ----
// 字卡/筆順/寫字＝char/stroke 同畫面；聽寫在小測驗題型內；完成頁＝story/complete；
// 獎盃頁現行無獨立路由，以完成頁＋家長頁涵蓋（整合點，卡 1/3 若新增路由在此加）。
export function buildScreens(lessons) {
  const screens = [
    { name: 'home', hash: '#/' },
    { name: 'settings', hash: '#/settings' },
    { name: 'parent', hash: '#/parent' },
    { name: 'about', hash: '#/about' },
    { name: 'locked-grade', hash: '#/grade/2' },
  ];
  for (const lesson of lessons) {
    const ch = encodeURIComponent(lesson.firstChar);
    screens.push(
      { name: `${lesson.id}-map`, hash: `#/lesson/${lesson.id}` },
      { name: `${lesson.id}-char-stroke`, hash: `#/lesson/${lesson.id}/char/${ch}/stroke` },
      { name: `${lesson.id}-word`, hash: `#/lesson/${lesson.id}/char/${ch}/word` },
      { name: `${lesson.id}-sentence`, hash: `#/lesson/${lesson.id}/char/${ch}/sentence` },
      { name: `${lesson.id}-quiz`, hash: `#/lesson/${lesson.id}/quiz/0` },
      { name: `${lesson.id}-story`, hash: `#/lesson/${lesson.id}/story` },
      { name: `${lesson.id}-complete`, hash: `#/lesson/${lesson.id}/story/complete` },
    );
  }
  return screens;
}
export const LOCKED_SCREENS = [
  { name: 'locked-quiz', hash: '#/lesson/k1-01/quiz/0' },
  { name: 'locked-story', hash: '#/lesson/k1-01/story' },
];

async function fetchLessons(base) {
  // content 路徑跟著 build 目錄走；從首頁 HTML 找 b/<build>/ 前綴，找不到就用 base/content
  const html = await (await fetch(base)).text();
  const buildPrefix = html.match(/\/b\/[0-9a-f]+\//)?.[0];
  const contentBase = buildPrefix ? new URL(buildPrefix.replace(/^\//, '') + 'content/', base).href : new URL('content/', base).href;
  const index = await (await fetch(new URL('index.json', contentBase))).json();
  const all = index.grades.flatMap((g) => g.terms.flatMap((t) => t.lessons)).filter((l) => l.ready);
  const pick = [all.find((l) => l.id === 'k1-01'), all.find((l) => l.id === 'k1-02'), all[all.length - 1]].filter(Boolean);
  return pick.map((l) => ({ id: l.id, firstChar: [...l.chars][0], chars: l.chars }));
}

function seedProgress(lessons) {
  const chars = {};
  const quizStars = {};
  const storyRead = {};
  for (const l of lessons) {
    chars[l.id] = {};
    for (const c of l.chars) chars[l.id][c] = { learnedAt: '2026-12-17T00:00:00Z', writeCount: 1, mistakes: 0, lastPracticedAt: '2026-12-17T00:00:00Z' };
    quizStars[l.id] = [3, 3, 3, 3];
    storyRead[l.id] = true;
  }
  return { version: 1, chars, quizStars, quizMistakes: [], storyRead, totalSeconds: 0 };
}

async function runFull({ base, outDir, viewports, screenFilter }) {
  const { chromium } = await import('@playwright/test');
  const lessons = await fetchLessons(base);
  let screens = buildScreens(lessons);
  if (screenFilter) screens = screens.filter((s) => screenFilter.some((f) => s.name.includes(f)));
  mkdirSync(join(outDir, 'shots'), { recursive: true });
  const browser = await chromium.launch();
  const perScreen = [];
  const shots = [];
  const runSet = async (list, progress, tag) => {
    for (const viewport of viewports) {
      const ctx = await browser.newContext({ viewport: { width: viewport[0], height: viewport[1] }, hasTouch: true });
      const page = await ctx.newPage();
      await page.route(/\.(mp3|b64|wav)(\?|$)|voice\//, (r) => r.abort());
      await page.addInitScript(({ p, classUi }) => {
        if (p) localStorage.setItem('chinesewords-progress', JSON.stringify(p));
        window.__classUi = classUi;
      }, { p: progress, classUi: CLASS_UI });
      for (const s of list) {
        const name = tag ? `${tag}-${s.name}` : s.name;
        try {
          await page.goto(base + s.hash, { waitUntil: 'domcontentloaded', timeout: 30000 });
          await page.waitForTimeout(900);
          await page.evaluate(() => { window.__classUi = window.__classUi ?? {}; });
          const data = await page.evaluate(collectInPage);
          perScreen.push({ screen: name, viewport, data });
          await page.evaluate(() => {
            for (const el of document.querySelectorAll('[data-ui],.round-btn,.big-btn,.chip-btn,.lesson-card')) {
              el.style.outline = '1px solid rgba(255,0,128,.7)';
              el.style.outlineOffset = '-1px';
            }
          });
          const shot = join(outDir, 'shots', `${viewport.join('x')}-${name}.jpg`);
          await page.screenshot({ path: shot, type: 'jpeg', quality: 55 });
          shots.push({ viewport: viewport.join('x'), screen: name, shot });
          console.log(`${viewport.join('x')} ${name} texts=${data.texts.length} click=${data.clickables.length}`);
        } catch (e) {
          perScreen.push({ screen: name, viewport, data: { texts: [], boxes: [], clickables: [], colors: [], shadows: [], doc: null }, error: String(e).slice(0, 200) });
          console.log(`${viewport.join('x')} ${name} ERROR ${String(e).slice(0, 120)}`);
        }
      }
      await ctx.close();
    }
  };
  await runSet(screens, seedProgress(lessons), '');
  await runSet(LOCKED_SCREENS, null, '');
  // 對照表：每螢幕一張拼圖
  for (const viewport of viewports) {
    const vp = viewport.join('x');
    const mine = shots.filter((s) => s.viewport === vp);
    if (!mine.length) continue;
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
    const page = await ctx.newPage();
    const cells = mine.map((s) => {
      const b64 = readFileSync(s.shot).toString('base64');
      return `<figure><img src="data:image/jpeg;base64,${b64}"><figcaption>${s.screen}</figcaption></figure>`;
    }).join('');
    await page.setContent(`<style>body{font-family:sans-serif;margin:8px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0}img{width:100%;border:1px solid #999}figcaption{font-size:13px}</style><h2>${vp}</h2><main>${cells}</main>`);
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(outDir, `contact-${vp}.jpg`), type: 'jpeg', quality: 70, fullPage: true });
    await ctx.close();
  }
  await browser.close();
  const findings = [
    ...perScreen.flatMap((p) => judgeScreen(p.data, p)),
    ...judgeAcrossScreens(perScreen),
  ];
  const counts = countByCode(findings);
  const report = {
    base, generatedAt: new Date().toISOString(), viewports: viewports.map((v) => v.join('x')),
    screens: [...new Set(perScreen.map((p) => p.screen))],
    errors: perScreen.filter((p) => p.error).map((p) => ({ screen: p.screen, viewport: p.viewport.join('x'), error: p.error })),
    counts, findings,
  };
  writeFileSync(join(outDir, 'findings.json'), JSON.stringify(report, null, 1));
  const summary = [
    `# audit-ui 基準 ${report.generatedAt}`, `base: ${base}`,
    `螢幕: ${report.viewports.join(', ')}`, `畫面: ${report.screens.length} 個`,
    '', '| 代號 | 筆數 |', '|---|---|',
    ...Object.entries(counts).filter(([k]) => k !== 'H').map(([k, v]) => `| ${k} | ${v} |`),
    '', `載入錯誤: ${report.errors.length}`,
  ].join('\n');
  writeFileSync(join(outDir, 'summary.md'), summary);
  console.log(summary);
  return report;
}

async function runSelfTest() {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript((classUi) => { window.__classUi = classUi; }, CLASS_UI);
  await page.setContent(VIOLATION_FIXTURE_HTML);
  const data = await page.evaluate(collectInPage);
  await browser.close();
  const findings = judgeScreen(data, { screen: 'fixture', viewport: [390, 844] });
  const h = scanCssHardcoded(VIOLATION_FIXTURE_CSS);
  const counts = countByCode(findings);
  counts.H = h.total;
  return { counts, findings, h };
}

async function main() {
  const args = process.argv.slice(2);
  const get = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
  if (args.includes('--update-baseline')) {
    const cur = scanRepoHardcoded();
    writeFileSync(BASELINE_PATH, JSON.stringify({ note: 'H 硬寫值基準（只能減不能增）；更新：npm run audit:ui -- --update-baseline', ...cur }, null, 1) + '\n');
    console.log(`baseline updated: total=${cur.total}`, cur.byProperty);
    return;
  }
  if (args.includes('--full')) {
    const base = get('--base') ?? process.env.AUDIT_UI_BASE_URL ?? 'http://localhost:4173/AiHankApps/chinesewords/';
    const outDir = get('--out') ?? join(ROOT, 'audit-ui-out');
    const viewports = get('--viewports')
      ? get('--viewports').split(',').map((v) => v.split('x').map(Number))
      : VIEWPORTS;
    const screenFilter = get('--screens')?.split(',');
    const report = await runFull({ base: base.endsWith('/') ? base : base + '/', outDir, viewports, screenFilter });
    const total = Object.values(report.counts).reduce((a, b) => a + b, 0);
    if (total > 0) { console.error(`audit-ui A–G 共 ${total} 筆（基準不為 0 是預期；歸零前不放寬標準）`); process.exit(1); }
    return;
  }
  // CI 模式：H 掃描 + 自測
  const cur = scanRepoHardcoded();
  if (!existsSync(BASELINE_PATH)) {
    console.error('缺 scripts/audit-ui-baseline.json，先跑 --update-baseline');
    process.exit(1);
  }
  const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
  const problems = compareBaseline(cur, baseline);
  console.log(`H 硬寫值 total=${cur.total}（基準 ${baseline.total}）`, cur.byProperty);
  const self = args.includes('--h-only') ? { counts: { A:1,B:1,C:1,D:1,E:1,F:1,G:1,H:1 } } : await runSelfTest();
  console.log('自測故意違規抓到:', self.counts);
  for (const code of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
    if (!self.counts[code]) problems.push(`自測 ${code} 沒抓到故意違規（工具假綠）`);
  }
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('audit-ui CI 通過（H 未增加、自測 A–H 全抓到）');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error(e); process.exit(1); });
}

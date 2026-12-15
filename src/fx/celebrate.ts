// 答對的情緒回饋：灑花、彩紙、煙火。全部用 canvas 畫（不用 emoji、不用圖檔），
// 蓋在畫面最上層但不擋點擊，放完自己移除。
export type CelebrateKind = 'correct' | 'done' | 'finish';

interface Piece {
  x: number; y: number; vx: number; vy: number;
  rot: number; vr: number; size: number; color: string;
  shape: 'paper' | 'dot' | 'flower' | 'star' | 'spark';
  born: number; life: number; gravity: number; drag: number;
}

const COLORS = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#f783ac', '#ffa94d', '#b197fc', '#ffffff'];
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

let canvas: HTMLCanvasElement | null = null;
let pieces: Piece[] = [];
let timers: number[] = [];
let raf = 0;

function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function ensureCanvas(): HTMLCanvasElement | null {
  if (canvas && canvas.isConnected) return canvas;
  const c = document.createElement('canvas');
  c.className = 'fx-celebrate';
  c.setAttribute('aria-hidden', 'true');
  c.setAttribute('data-audit-ignore', '');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
  document.body.appendChild(c);
  canvas = c;
  return c;
}

function burst(now: number, cx: number, cy: number, count: number, power: number, firework: boolean) {
  for (let i = 0; i < count; i++) {
    const a = firework ? (Math.PI * 2 * i) / count + rand(-0.08, 0.08) : rand(-Math.PI * 0.95, -Math.PI * 0.05);
    const v = power * rand(0.45, 1);
    pieces.push({
      x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      rot: rand(0, Math.PI * 2), vr: rand(-9, 9), size: firework ? rand(4, 7) : rand(8, 15),
      color: pick(COLORS), shape: firework ? 'spark' : pick(['paper', 'paper', 'dot', 'flower', 'star'] as const),
      born: now, life: firework ? rand(0.9, 1.3) : rand(1.3, 1.9), gravity: firework ? 260 : 900, drag: firework ? 1.6 : 0.9,
    });
  }
}

function rain(now: number, w: number, count: number) {
  for (let i = 0; i < count; i++) {
    pieces.push({
      x: rand(0, w), y: rand(-80, -10), vx: rand(-40, 40), vy: rand(90, 220),
      rot: rand(0, Math.PI * 2), vr: rand(-4, 4), size: rand(10, 18), color: pick(COLORS),
      shape: pick(['flower', 'flower', 'paper', 'star'] as const), born: now + rand(0, 0.9), life: rand(2.2, 3.2), gravity: 120, drag: 0.4,
    });
  }
}

function drawPiece(ctx: CanvasRenderingContext2D, p: Piece, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.fillStyle = p.color;
  const s = p.size;
  if (p.shape === 'paper') {
    ctx.fillRect(-s / 2, -s / 4, s, s / 2);
  } else if (p.shape === 'dot' || p.shape === 'spark') {
    ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, Math.PI * 2); ctx.fill();
  } else if (p.shape === 'flower') {
    for (let i = 0; i < 5; i++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.beginPath(); ctx.ellipse(0, -s * 0.42, s * 0.24, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? s * 0.6 : s * 0.26;
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function frame(c: HTMLCanvasElement, last: number) {
  const now = performance.now() / 1000;
  const dt = Math.min(0.05, now - last);
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  pieces = pieces.filter((p) => now - p.born < p.life && p.y < h + 60);
  for (const p of pieces) {
    const age = now - p.born;
    if (age < 0) continue;
    p.vx *= 1 - p.drag * dt; p.vy = p.vy * (1 - p.drag * dt) + p.gravity * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    drawPiece(ctx, p, Math.max(0, Math.min(1, (p.life - age) / 0.45)));
  }
  if (pieces.length || timers.length) raf = requestAnimationFrame(() => frame(c, now));
  else { raf = 0; c.remove(); canvas = null; }
}

/** 放一段慶祝效果。origin 是畫面座標（預設畫面中間偏上）。 */
export function celebrate(kind: CelebrateKind = 'correct', origin?: { x: number; y: number }): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const c = ensureCanvas();
  if (!c || !c.getContext) return;
  const w = window.innerWidth, h = window.innerHeight;
  const calm = reducedMotion();
  const scale = calm ? 0.3 : 1;
  const now = performance.now() / 1000;
  const ox = origin?.x ?? w / 2, oy = origin?.y ?? h * 0.42;
  const later = (ms: number, fn: () => void) => {
    const id = window.setTimeout(() => { timers = timers.filter((t) => t !== id); fn(); }, ms);
    timers.push(id);
  };
  if (kind === 'correct') {
    burst(now, ox, oy, Math.round(46 * scale), Math.min(w, h) * 1.25, false);
  } else if (kind === 'done') {
    burst(now, ox, oy, Math.round(40 * scale), Math.min(w, h) * 1.15, false);
    rain(now, w, Math.round(26 * scale));
  } else {
    rain(now, w, Math.round(60 * scale));
    const shots = calm ? 1 : 5;
    for (let i = 0; i < shots; i++) {
      later(i * 380, () => {
        const t = performance.now() / 1000;
        burst(t, rand(w * 0.18, w * 0.82), rand(h * 0.16, h * 0.45), 34, Math.min(w, h) * 0.62, true);
        burst(t, w / 2, h * 0.55, Math.round(18 * scale), Math.min(w, h) * 1.1, false);
      });
    }
  }
  if (!raf) raf = requestAnimationFrame(() => frame(c, now));
}

/** 元件中心當作效果的起點。 */
export function centerOf(el: Element | null | undefined): { x: number; y: number } | undefined {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined;
}

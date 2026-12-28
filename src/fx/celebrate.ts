// 答對的情緒回饋：灑花、彩紙、煙火。看板 #184（Hank #133）：
// 主體一律 AI 生黏土風素材（public/fx-ai/*.webp.b64，去背切幀），
// 程式只做位移/旋轉/縮放/淡出，不再用 canvas 幾何形狀拼圖。
// 蓋在畫面最上層但不擋點擊，放完自己移除。
export type CelebrateKind = 'correct' | 'done' | 'finish';

interface Piece {
  x: number; y: number; vx: number; vy: number;
  rot: number; vr: number; size: number;
  sprite: number; // -1 = 煙火整圖，其餘為彩紙素材索引
  born: number; life: number; gravity: number; drag: number;
}

const SPRITES = [
  'confetti-01', 'confetti-02', 'confetti-03', 'confetti-04', 'confetti-06',
  'confetti-07', 'confetti-08', 'confetti-09', 'confetti-11', 'confetti-12',
];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

let canvas: HTMLCanvasElement | null = null;
let pieces: Piece[] = [];
let timers: number[] = [];
let raf = 0;

// AI 素材載入：fetch .webp.b64 文字轉 data URI（同 companions-ai 慣例）。
const spriteCache = new Map<string, HTMLImageElement>();
const failedSprites = new Set<string>();
// Headers and body both need a deadline; retain the next-celebration retry policy.
async function readSprite(name: string): Promise<string> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Celebration sprite download timed out'));
      controller.abort();
    }, 15_000);
  });
  try {
    const download = fetch(`${import.meta.env.BASE_URL}fx-ai/${name}.webp.b64?v=184`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
    return await Promise.race([download, deadline]);
  } finally {
    clearTimeout(timer!);
  }
}
function loadSprite(name: string): HTMLImageElement {
  let img = spriteCache.get(name);
  if (!img) {
    img = new Image();
    // A successful HTTP body can still fail image decoding. Retry next celebration.
    img.onerror = () => { failedSprites.add(name); };
    spriteCache.set(name, img);
    readSprite(name)
      .then((b64) => { img!.src = `data:image/webp;base64,${b64.trim()}`; })
      .catch(() => { failedSprites.add(name); });
  }
  return img;
}
function spriteReady(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0;
}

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
  if (firework) {
    // 煙火：AI 整圖一張，放大＋淡出（位移/縮放/淡出）。
    pieces.push({
      x: cx, y: cy, vx: 0, vy: -30, rot: rand(-0.15, 0.15), vr: 0,
      size: Math.min(window.innerWidth, window.innerHeight) * 0.55,
      sprite: -1, born: now, life: rand(0.9, 1.3), gravity: 60, drag: 0.6,
    });
    count = Math.round(count / 3);
  }
  for (let i = 0; i < count; i++) {
    const a = firework ? (Math.PI * 2 * i) / count + rand(-0.08, 0.08) : rand(-Math.PI * 0.95, -Math.PI * 0.05);
    const v = power * rand(0.45, 1);
    pieces.push({
      x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      rot: rand(0, Math.PI * 2), vr: rand(-9, 9), size: rand(22, 40),
      sprite: Math.floor(Math.random() * SPRITES.length),
      born: now, life: rand(1.3, 1.9), gravity: 900, drag: 0.9,
    });
  }
}

function rain(now: number, w: number, count: number) {
  for (let i = 0; i < count; i++) {
    pieces.push({
      x: rand(0, w), y: rand(-80, -10), vx: rand(-40, 40), vy: rand(90, 220),
      rot: rand(0, Math.PI * 2), vr: rand(-4, 4), size: rand(26, 46),
      sprite: Math.floor(Math.random() * SPRITES.length),
      born: now + rand(0, 0.9), life: rand(2.2, 3.2), gravity: 120, drag: 0.4,
    });
  }
}

function drawPiece(ctx: CanvasRenderingContext2D, p: Piece, alpha: number, age: number) {
  const img = loadSprite(p.sprite < 0 ? 'firework' : SPRITES[p.sprite]);
  if (!spriteReady(img)) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  // 煙火整圖隨年齡放大；彩紙固定大小旋轉落下。
  const s = p.sprite < 0 ? p.size * (0.35 + 0.65 * Math.min(1, age / (p.life * 0.7))) : p.size;
  const ratio = img.naturalHeight / img.naturalWidth;
  ctx.drawImage(img, -s / 2, (-s * ratio) / 2, s, s * ratio);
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
    drawPiece(ctx, p, Math.max(0, Math.min(1, (p.life - age) / 0.45)), age);
  }
  if (pieces.length || timers.length) raf = requestAnimationFrame(() => frame(c, now));
  else { raf = 0; c.remove(); canvas = null; }
}

/** 放一段慶祝效果。origin 是畫面座標（預設畫面中間偏上）。 */
export function celebrate(kind: CelebrateKind = 'correct', origin?: { x: number; y: number }): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const c = ensureCanvas();
  if (!c || !c.getContext) return;
  // Only retry failed assets on the next celebration, not every animation frame.
  for (const name of failedSprites) spriteCache.delete(name);
  failedSprites.clear();
  // 先預載素材，第一次慶祝也不會空畫面太久。
  for (const name of SPRITES) loadSprite(name);
  loadSprite('firework');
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

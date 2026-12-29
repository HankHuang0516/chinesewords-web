import { useEffect, useMemo, useRef, useState } from 'react';
import type { CharData } from '../data/types';
import { say, sayFeedback } from '../speech/say';
import { celebrate, centerOf } from '../fx/celebrate';
import { STROKE_SPEED, currentSettings } from '../settings/settings';
import './clay-write.css';
import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';

type Pt = [number, number];

// 看板 #184（Hank #133）：小芽臉與方向箭頭改 AI 生黏土素材
// （public/fx-ai/*.webp.b64），程式只做位移/旋轉，不再用 SVG 幾何拼。
const fxCache = new Map<string, Promise<string>>();
async function downloadFxSprite(name: string): Promise<string> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('FX sprite timeout'));
    }, 15_000);
  });
  try {
    const request = fetch(`${import.meta.env.BASE_URL}fx-ai/${name}.webp.b64?v=184`, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
    const b64 = await Promise.race([request, timeout]);
    return `data:image/webp;base64,${b64.trim()}`;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
function fxSpriteUrl(name: string): Promise<string> {
  let hit = fxCache.get(name);
  if (!hit) {
    hit = downloadFxSprite(name)
      .catch((error) => { fxCache.delete(name); throw error; });
    fxCache.set(name, hit);
  }
  return hit;
}
function useFxSprite(name: string): { url: string; onError: () => void } | null {
  const [value, setValue] = useState<{ url: string; request: Promise<string> } | null>(null);
  useEffect(() => {
    let alive = true;
    const request = fxSpriteUrl(name);
    request.then((url) => { if (alive) setValue({ url, request }); }).catch(() => { /* 缺圖就不顯示，不退回幾何 */ });
    return () => { alive = false; };
  }, [name]);
  if (!value) return null;
  return {
    url: value.url,
    onError: () => {
      // A late error from an old consumer must not evict a newer successful load.
      if (fxCache.get(name) === value.request) fxCache.delete(name);
      setValue((current) => current === value ? null : current);
    },
  };
}


/** hanziWriter medians 是 1024 方格、y 向上（900-y）；轉回 y 向下。 */
function strokePoints(data: CharData): Pt[][] {
  return data.hanziWriter.medians.map((m) => m.map(([x, y]) => [x, 900 - y] as Pt));
}

function cumLen(pts: Pt[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return out;
}
function pointAt(pts: Pt[], cum: number[], d: number): Pt {
  const total = cum[cum.length - 1];
  const dd = Math.max(0, Math.min(total, d));
  let i = 1;
  while (i < cum.length - 1 && cum[i] < dd) i++;
  const seg = cum[i] - cum[i - 1] || 1;
  const t = (dd - cum[i - 1]) / seg;
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
}
function partialPath(pts: Pt[], cum: number[], d: number): string {
  if (d <= 0) return '';
  const parts: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] <= d) parts.push(pts[i]);
    else break;
  }
  parts.push(pointAt(pts, cum, d));
  return 'M ' + parts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ');
}
function fullPath(pts: Pt[]): string {
  return 'M ' + pts.map(([x, y]) => `${x} ${y}`).join(' L ');
}
/** 把點投影到折線上，回傳弧長位置與距離。 */
function project(pts: Pt[], cum: number[], p: Pt): { d: number; dist: number } {
  let best = { d: 0, dist: Infinity };
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i];
    const vx = bx - ax; const vy = by - ay;
    const len2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * vx + (p[1] - ay) * vy) / len2));
    const qx = ax + vx * t; const qy = ay + vy * t;
    const dist = Math.hypot(p[0] - qx, p[1] - qy);
    if (dist < best.dist) best = { d: cum[i - 1] + Math.sqrt(len2) * t, dist };
  }
  return best;
}

function popSound() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(520, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.18, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.2);
  } catch { /* 音效失敗不擋流程 */ }
}

const OFF = 150;      // 離凹槽多遠算推偏（1024 座標）
const BACK = 60;      // 往回推多少算推反

export function ClayWrite({ data, onDone, onMistake, onCorrectStroke, onInstruction }: {
  data: CharData;
  onDone: (mistakes: number) => void;
  onMistake: (stroke: number) => void;
  onCorrectStroke: () => void;
  onInstruction: (text: string) => void;
}) {
  const strokes = useMemo(() => strokePoints(data), [data]);
  const cums = useMemo(() => strokes.map(cumLen), [strokes]);
  const totals = cums.map((c) => c[c.length - 1]);
  const [strokeIdx, setStrokeIdx] = useState(0);
  const [progress, setProgress] = useState<number[]>(() => strokes.map(() => 0));
  const [fails, setFails] = useState(0);
  const [state, setState] = useState<'ready' | 'off' | 'reverse' | 'demo' | 'stroke-done' | 'done'>('ready');
  const [bounce, setBounce] = useState(0);
  const arrowUrl = useFxSprite('arrow');
  const xiaoyaUrl = useFxSprite('xiaoya-face');
  const dragRef = useRef<number | null>(null);
  const pageHidden = useRef(false);
  const canPush = () => !pageHidden.current && document.visibilityState !== 'hidden'
    && !phoneSideways() && !document.querySelector('dialog.orientation-notice[open]');
  useEffect(() => {
    // A suspended page can lose the pointercancel event. Keep the actual
    // clay progress, but never allow the interrupted pointer to continue.
    const interrupt = () => { dragRef.current = null; };
    const onVisibility = () => { if (document.visibilityState === 'hidden') interrupt(); };
    const onPageHide = () => { pageHidden.current = true; interrupt(); };
    const onPageShow = () => { pageHidden.current = false; };
    const orientation = window.matchMedia?.(SIDEWAYS_QUERY);
    const onOrientation = () => { if (orientation?.matches) interrupt(); };
    orientation?.addEventListener('change', onOrientation);
    window.addEventListener('blur', interrupt);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      orientation?.removeEventListener('change', onOrientation);
      window.removeEventListener('blur', interrupt);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  const failedThisDrag = useRef(false);
  const totalFails = useRef(0);
  const lastSay = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const doneRef = useRef(false);
  const failsRef = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const demoFrame = useRef<number | null>(null);

  const later = (callback: () => void, delay: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      callback();
    }, delay);
    timers.current.add(id);
  };

  const cancelPending = () => {
    for (const id of timers.current) clearTimeout(id);
    timers.current.clear();
    if (demoFrame.current !== null) cancelAnimationFrame(demoFrame.current);
    demoFrame.current = null;
  };

  const cur = Math.min(strokeIdx, strokes.length - 1);
  const head = pointAt(strokes[cur], cums[cur], progress[cur]);
  const nextPt = pointAt(strokes[cur], cums[cur], Math.min(totals[cur], progress[cur] + 90));
  const ang = Math.atan2(nextPt[1] - head[1], nextPt[0] - head[0]) * 180 / Math.PI;

  const encourage = () => {
    const now = Date.now();
    if (now - lastSay.current > 1600) { lastSay.current = now; sayFeedback('wrong', '再試一次'); }
  };

  const demo = (idx: number) => {
    dragRef.current = null;
    setState('demo');
    const target = totals[idx] * 0.35;
    const dur = 1400 / STROKE_SPEED[currentSettings().strokeSpeed].speed;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      setProgress((p) => { const n = [...p]; n[idx] = Math.max(n[idx], target * k); return n; });
      if (k < 1) demoFrame.current = requestAnimationFrame(tick);
      else { demoFrame.current = null; failsRef.current = 0; setFails(0); setState('ready'); }
    };
    demoFrame.current = requestAnimationFrame(tick);
  };

  const registerFail = () => {
    totalFails.current += 1;
    onMistake(cur);
    encourage();
    const nf = ++failsRef.current;
    setFails(nf);
    // Schedule exactly once for this group of failures, outside a state updater.
    if (nf === 3) later(() => demo(cur), 450);
  };

  const finishStroke = (idx: number) => {
    // A successful stroke supersedes delayed hints for that stroke.
    cancelPending();
    failsRef.current = 0;
    onCorrectStroke();
    popSound();
    setBounce((b) => b + 1);
    setFails(0);
    if (idx + 1 >= strokes.length) {
      if (doneRef.current) return;
      doneRef.current = true;
      setState('done');
      const m = data.say.match(/\[\[(audio\/[^\]]+)\]\]/);
      if (m) say(`[[${m[1]}]]`); else say(data.say);
      celebrate('done', centerOf(svgRef.current));
      later(() => onDone(totalFails.current), 700);
    } else {
      setState('stroke-done');
      later(() => { setStrokeIdx(idx + 1); setState('ready'); }, 550);
    }
  };

  const toSvg = (e: React.PointerEvent): Pt => {
    const r = svgRef.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * 1024, (e.clientY - r.top) / r.height * 1024];
  };

  const onDown = (e: React.PointerEvent) => {
    if (!canPush() || !e.isPrimary || e.button !== 0 || dragRef.current !== null) return;
    if (state === 'done' || state === 'demo' || state === 'stroke-done') return;
    const p = toSvg(e);
    if (Math.hypot(p[0] - head[0], p[1] - head[1]) > 190) return;
    dragRef.current = e.pointerId;
    failedThisDrag.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (dragRef.current !== e.pointerId || state === 'done' || state === 'demo') return;
    if (!canPush()) { dragRef.current = null; return; }
    const p = toSvg(e);
    const { d, dist } = project(strokes[cur], cums[cur], p);
    if (dist > OFF) {
      if (!failedThisDrag.current) {
        failedThisDrag.current = true;
        dragRef.current = null;
        setState('off');
        registerFail();
        later(() => setState((s) => (s === 'off' ? 'ready' : s)), 900);
      }
      return;
    }
    if (d < progress[cur] - BACK) {
      if (state !== 'reverse') {
        // Record the same wrong-direction episode that shows the feedback.
        totalFails.current += 1;
        onMistake(cur);
      }
      setState('reverse');
      return;
    }
    if (state === 'reverse' || state === 'off') setState('ready');
    if (d > progress[cur]) {
      const nd = Math.min(d, totals[cur]);
      setProgress((pr) => { const n = [...pr]; n[cur] = nd; return n; });
      if (nd >= totals[cur] - 12) {
        dragRef.current = null;
        setProgress((pr) => { const n = [...pr]; n[cur] = totals[cur]; return n; });
        finishStroke(cur);
      }
    }
  };
  const onUp = (e: React.PointerEvent) => {
    if (dragRef.current === e.pointerId) dragRef.current = null;
  };

  useEffect(() => {
    setProgress(strokes.map(() => 0));
    setStrokeIdx(0);
    setFails(0);
    setState('ready');
    doneRef.current = false;
    totalFails.current = 0;
    failsRef.current = 0;
    dragRef.current = null;
    return cancelPending;
  }, [data.char, strokes]);

  useEffect(() => {
    const instruction = {
      off: '推偏了，回到黏土球',
      reverse: '方向反囉，照綠色箭頭推',
      demo: '看小芽推一小段',
      'stroke-done': '這一筆推好了！',
      done: '寫完了，好棒！',
      ready: `沿凹槽推第 ${cur + 1} 筆`,
    };
    onInstruction(instruction[state]);
  }, [cur, state, onInstruction]);

  return (
    <div className="clay-board" data-testid="clay-board" data-state={state} data-stroke={cur}
      data-progress={Math.round(progress[cur])} data-total={Math.round(totals[cur])}
      data-head={`${Math.round(head[0])},${Math.round(head[1])}`} data-fails={fails}>
      <svg ref={svgRef} viewBox="0 0 1024 1024" className="clay-svg"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp}
        role="img" aria-label={`把黏土沿凹槽推，寫${data.char}`}>
        <defs>
          <radialGradient id="clay-ball" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#ffd9a0" /><stop offset="45%" stopColor="#ff9e57" /><stop offset="100%" stopColor="#e56b2d" />
          </radialGradient>
          <linearGradient id="clay-strip" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffb26b" /><stop offset="55%" stopColor="#ff8a3d" /><stop offset="100%" stopColor="#dd6423" />
          </linearGradient>
          <filter id="clay-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#5b3413" floodOpacity="0.45" />
          </filter>
        </defs>
        {strokes.map((pts, i) => (
          <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={fullPath(pts)} stroke="#7c4a21" strokeWidth="118" opacity="0.55" transform="translate(0 8)" />
            <path d={fullPath(pts)} stroke={i === cur && state !== 'done' ? '#a06a35' : '#8a5a2e'} strokeWidth="112" />
            <path d={fullPath(pts)} stroke={i === cur && state !== 'done' ? '#c68b4a' : '#96652f'} strokeWidth="92" className={i === cur && state !== 'done' ? 'groove-live' : ''} />
          </g>
        ))}
        <g key={bounce} className={state === 'done' ? 'clay-pop' : bounce ? 'clay-bounce' : ''} style={{ transformOrigin: '512px 512px' }}>
          {strokes.map((pts, i) => progress[i] > 4 && (
            <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#clay-shadow)">
              <path d={partialPath(pts, cums[i], progress[i])} stroke="url(#clay-strip)" strokeWidth="86" />
              <path d={partialPath(pts, cums[i], progress[i])} stroke="#ffe3c2" strokeWidth="26" opacity="0.55" transform="translate(-13 -15)" />
            </g>
          ))}
        </g>
        {state !== 'done' && (
          <g className={state === 'demo' ? 'clay-demo-head' : ''}>
            <circle cx={head[0]} cy={head[1]} r="62" fill="url(#clay-ball)" filter="url(#clay-shadow)" />
            <ellipse cx={head[0] - 20} cy={head[1] - 24} rx="20" ry="13" fill="#fff3e0" opacity="0.85" />
          </g>
        )}
        {(state === 'reverse' || (state === 'ready' && progress[cur] === 0)) && (
          <g transform={`translate(${head[0]} ${head[1]}) rotate(${ang})`} className="clay-arrow" aria-hidden>
            {arrowUrl && <image href={arrowUrl.url} onError={arrowUrl.onError} x={30} y={-42} width={108} height={84} />}
          </g>
        )}
        {state === 'demo' && (
          <g transform={`translate(${head[0] + 70} ${head[1] - 90})`} aria-hidden>
            {xiaoyaUrl && <image href={xiaoyaUrl.url} onError={xiaoyaUrl.onError} x={-58} y={-72} width={116} height={138} />}
          </g>
        )}
      </svg>
    </div>
  );
}


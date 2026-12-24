import { useEffect, useRef, useState } from 'react';
import './gesture-guide.css';
import { Art } from '../art/Art';

/**
 * 首次手勢引導（看板 #179）：不阻塞步驟的動畫帶做第一步。
 * - overlay 全部 pointer-events: none，不擋按鈕、不鎖畫面；
 * - 孩子任一 pointerdown（開始操作）立即淡出，並記住看過，同關不再自動顯示；
 * - 手勢軌跡對齊實際元件位置（量測 from/to 中心，拖曳走弧線、描寫沿筆畫 median）；
 * - 動畫主體一律 AI 生成素材（Hank #133）：手指 public/art/ui/finger-up.webp、
 *   幽靈字卡 public/art/ui/stage-skins/word-tile.webp；CSS 只做位移/縮放，不拼幾何形狀。
 * - prefers-reduced-motion：只顯示靜態手指 + 文案，不跑軌跡動畫。
 */
export type GuideKind = 'drag' | 'tap' | 'trace';

interface Pt {
  x: number;
  y: number;
}

export function GestureGuide({
  guideKey,
  kind,
  caption,
  fromSelector,
  toSelector,
  tracePoints,
  ghostLabel,
  captionInside = false,
  captionAbove,
  onSeen,
}: {
  guideKey: string;
  kind: GuideKind;
  caption: string;
  /** drag 起點元件（字卡區）；tap/trace 不需要 */
  fromSelector?: string;
  /** 目標元件（格子／按鈕／米字格） */
  toSelector: string;
  /** trace：目標元件內的正規化軌跡點（0~1），沿第一筆實際筆畫 */
  tracePoints?: Pt[];
  /** drag 幽靈卡上的字（不洩漏答案時用「？」） */
  ghostLabel?: string;
  /** 文案放在目標元件裡面靠下（空白的寫字板），不壓到上方的題目文字 */
  captionInside?: boolean;
  /** 點按：文案放在這個元件（整本故事書）的正上方，手指放在按鈕和字牌下面、由下往上指 */
  captionAbove?: string;
  onSeen: (guideKey: string) => void;
}) {
  const [geo, setGeo] = useState<{ from: Pt; to: Pt; trace: Pt[]; fromBottom: number; toTop: number; toBottom: number; toCenterX: number; aboveTop: number | null } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [tracePos, setTracePos] = useState<Pt | null>(null);
  const [gone, setGone] = useState(false);
  const seenRef = useRef(false);
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const finish = () => {
    if (seenRef.current) return;
    seenRef.current = true;
    onSeen(guideKey);
    setLeaving(true);
    setTimeout(() => setGone(true), 280);
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  // 量測實際元件位置（進場、resize、捲動時重算，對齊不跑掉）
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      const toEl = document.querySelector(toSelector);
      if (!toEl) return;
      const tr = toEl.getBoundingClientRect();
      const to = { x: tr.left + tr.width / 2, y: tr.top + tr.height / 2 };
      let from = to;
      let fromBottom = 0;
      if (fromSelector) {
        const fr = document.querySelector(fromSelector)?.getBoundingClientRect();
        if (fr) {
          from = { x: fr.left + fr.width / 2, y: fr.top + fr.height / 2 };
          fromBottom = fr.bottom;
          // Hank #133 快檢：引導圖不得蓋住字卡/文字/按鈕。
          // 拖曳動畫改在空格與字卡區之間的空帶內上下示範，不壓到兩端元件。
          if (kind === 'drag' && fr.top > tr.bottom + 150) {
            from = { x: to.x, y: fr.top - 52 };
            to.y = tr.bottom + 52;
          } else if (kind === 'drag' && tr.top > 250) {
            // 空帶太窄：在空格上方空區示範往下拖進格子，不壓空格/字卡
            from = { x: to.x, y: tr.top - 150 };
            to.y = tr.top - 66;
          } else if (kind === 'drag') {
            // 空格太靠上：在空格左側空區示範，不壓空格/字卡/標題
            const sideX = Math.max(36, tr.left - 44);
            from = { x: sideX, y: to.y + 86 };
            to.x = sideX;
          }
        }
      }
      // 點按：手放在按鈕左側指著按鈕，不蓋住按鈕本身
      const above = captionAbove ? document.querySelector(captionAbove)?.getBoundingClientRect() : undefined;
      if (kind === 'tap' && above) {
        const bottoms = [...toEl.children].map((el) => el.getBoundingClientRect().bottom);
        to.y = Math.max(tr.bottom, ...bottoms) + 32;
        from = to;
      } else if (kind === 'tap') {
        to.x = Math.max(34, tr.left - 30);
      }
      const trace = (tracePoints ?? []).map((p) => ({
        x: tr.left + p.x * tr.width,
        y: tr.top + p.y * tr.height,
      }));
      if (trace.length > 0) from = trace[0];
      setGeo({ from, to: trace.length > 0 ? trace[trace.length - 1] : to, trace, fromBottom, toTop: tr.top, toBottom: tr.bottom, toCenterX: tr.left + tr.width / 2, aboveTop: above ? above.top : null });
    };
    raf = requestAnimationFrame(measure);
    const t = setTimeout(measure, 350);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [fromSelector, toSelector, tracePoints, captionAbove]);

  // 描寫：手指沿第一筆實際軌跡走（JS 依弧長插值，節奏先慢後順、停一下再重播）
  useEffect(() => {
    if (kind !== 'trace' || reduced || !geo || geo.trace.length < 2) return;
    const pts = geo.trace;
    const seg: number[] = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      seg.push(total);
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = ((now - start) % 3000) / 3000;
      const move = t < 0.12 ? 0 : t > 0.78 ? 1 : (t - 0.12) / 0.66;
      const eased = move * move * (3 - 2 * move);
      const dist = eased * total;
      let i = seg.findIndex((d) => d >= dist);
      if (i < 0) i = seg.length - 1;
      const prev = i === 0 ? 0 : seg[i - 1];
      const f = seg[i] === prev ? 0 : (dist - prev) / (seg[i] - prev);
      setTracePos({
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * f,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [kind, reduced, geo]);

  // 任一操作即淡出（capture 只聽不擋，孩子照常操作）；離開畫面也算看過
  useEffect(() => {
    const onDown = () => finishRef.current();
    window.addEventListener('pointerdown', onDown, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      if (!seenRef.current) {
        seenRef.current = true;
        onSeen(guideKey);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideKey]);

  if (gone || !geo) return null;

  const dx = geo.to.x - geo.from.x;
  const dy = geo.to.y - geo.from.y;
  // 拖曳弧線控制點：往上拱，軌跡自然不直線生硬
  const mid = { x: (geo.from.x + geo.to.x) / 2, y: (geo.from.y + geo.to.y) / 2 };
  // 文案不蓋題目/下一步：目標靠底（故事下一頁）放目標上方；拖曳/描寫放畫面下方空區；點按放目標下方
  const captionY = geo.aboveTop !== null
    ? Math.max(8, geo.aboveTop - 72)
    : captionInside
    ? geo.toBottom - 80
    : kind === 'drag'
      ? Math.max(84, geo.toTop - 196)
      : kind === 'trace'
        ? Math.max(96, geo.toTop - 50)
        : Math.max(84, geo.toTop - 64);
  const captionX = geo.aboveTop !== null
    ? window.innerWidth / 2
    : captionInside
    ? geo.toCenterX
    : kind === 'tap'
      ? Math.max(110, Math.min(window.innerWidth - 110, geo.to.x))
      : kind === 'trace' && window.innerWidth > 900
        ? window.innerWidth * 0.26
        : window.innerWidth / 2;

  return (
    <div
      className={`gesture-guide${captionInside ? ' gesture-guide-inside' : ''}${geo.aboveTop !== null ? ' gesture-guide-above' : ''}${leaving ? ' gesture-guide-leaving' : ''}`}
      data-testid="gesture-guide"
      data-guide-key={guideKey}
      data-guide-kind={kind}
      aria-hidden
    >
      <div
        className={`gesture-hand gesture-hand-${kind}${reduced ? ' gesture-hand-static' : ''}`}
        style={
          {
            left: reduced ? geo.to.x : tracePos ? tracePos.x : geo.from.x,
            top: reduced ? geo.to.y : tracePos ? tracePos.y : geo.from.y,
            '--dx': `${dx}px`,
            '--dy': `${dy}px`,
            '--mx': `${mid.x - geo.from.x}px`,
            '--my': `${mid.y - geo.from.y}px`,
          } as React.CSSProperties
        }
      >
        {kind === 'drag' && (
          <span className="gesture-ghost-card">
            <Art id="ui/stage-skins/word-tile" decorative className="gesture-ghost-art" />
            <span className="gesture-ghost-label">{ghostLabel ?? '？'}</span>
          </span>
        )}
        <Art id="ui/finger-up" decorative className="gesture-finger" />
      </div>
      <p className="gesture-caption" style={{ left: captionX, top: captionY }}>
        {caption}
      </p>
    </div>
  );
}

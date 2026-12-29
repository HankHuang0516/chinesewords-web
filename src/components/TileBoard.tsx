import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { RubyChar } from '../data/types';
import { Ruby } from './Ruby';
import { sayFeedback, stopSaying } from '../speech/say';
import './tile-feedback.css';

export interface Tile {
  id: string;
  item: RubyChar;
  rotate: number;
}

/** 穩定的洗牌：同一題每次進來順序一樣，e2e 也好寫。 */
export function seededShuffle<T>(arr: T[], seedText: string): T[] {
  let seed = 0;
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return seed / 0xffffffff;
  };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function hitSlot(
  x: number,
  y: number,
  rects: ({ left: number; top: number; right: number; bottom: number } | null)[],
  pad = 14,
): number {
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r && x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) {
      return i;
    }
  }
  return -1;
}

interface DragState {
  pointerId: number;
  tileId: string;
  x: number;
  y: number;
  startX: number;
  startY: number;
}

export function TileBoard({
  slots,
  tiles,
  ghost = false,
  onComplete,
  onWrong,
  hintAfter = 3,
  slotSize = 84,
  beforeSlots,
  afterSlots,
  middle,
}: {
  slots: RubyChar[];
  tiles: Tile[];
  ghost?: boolean;
  onComplete: () => void;
  /** 放錯時通知外面（測驗碎心、記錯題用）；回傳 true 表示外面已處理念話 */
  onWrong?: (tileChar: string, slotIndex: number) => boolean | void;
  /** 同一題錯幾次後，第一個空格的正確字卡發光 */
  hintAfter?: number;
  slotSize?: number;
  /** 格子列前後要一起排的內容（測驗的句子前後段） */
  beforeSlots?: ReactNode;
  afterSlots?: ReactNode;
  /** 格子列與字卡區之間（測驗的圖） */
  middle?: ReactNode;
}) {
  const [placed, setPlaced] = useState<(string | null)[]>(() => slots.map(() => null));
  const [drag, setDrag] = useState<DragState | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState<number[]>(() => slots.map(() => 0));
  const [done, setDone] = useState(false);
  const completionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (completionTimer.current) clearTimeout(completionTimer.current);
    if (shakeTimer.current) clearTimeout(shakeTimer.current);
  }, []);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tileRefs = useRef(new Map<string, HTMLButtonElement>());
  const [returning, setReturning] = useState<{ tileId: string; fromX: number; fromY: number; toX: number; toY: number; started: boolean } | null>(null);
  const returningRef = useRef<number | null>(null);
  const returningGeneration = useRef(0);
  useEffect(() => () => { returningRef.current = null; }, []);
  const dragRef = useRef<DragState | null>(null);
  const pageHidden = useRef(false);
  const inputBlocked = () => pageHidden.current || document.visibilityState === 'hidden'
    || phoneSideways() || Boolean(document.querySelector('dialog.orientation-notice[open]'));
  const interruptDrag = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDrag(null);
  };
  useEffect(() => {
    // A tab switch or page suspension can interrupt a drag without pointercancel.
    const onPageHide = () => { pageHidden.current = true; interruptDrag(); };
    const onPageShow = () => { pageHidden.current = false; };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') interruptDrag();
    };
    const orientation = window.matchMedia?.(SIDEWAYS_QUERY);
    const onOrientation = () => { if (orientation?.matches) interruptDrag(); };
    orientation?.addEventListener('change', onOrientation);
    window.addEventListener('blur', interruptDrag);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      orientation?.removeEventListener('change', onOrientation);
      window.removeEventListener('blur', interruptDrag);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const tileById = useMemo(() => new Map(tiles.map((t) => [t.id, t])), [tiles]);
  const usedIds = new Set(placed.filter(Boolean) as string[]);
  const hintIndex = mistakes.reduce((sum, count) => sum + count, 0) >= hintAfter
    ? placed.findIndex(id => !id)
    : -1;

  const tryPlace = useCallback(
    (tileId: string, slotIndex: number) => {
      if (done || slotIndex < 0 || placed[slotIndex]) return;
      const tile = tileById.get(tileId);
      if (!tile) return;
      if (tile.item.c === slots[slotIndex].c) {
        const next = [...placed];
        next[slotIndex] = tileId;
        setPlaced(next);
        setSelected(null);
        if (next.every(Boolean)) {
          setDone(true);
          completionTimer.current = setTimeout(onComplete, 400);
        }
      } else {
        setShakeId(tileId);
        if (shakeTimer.current) clearTimeout(shakeTimer.current);
        shakeTimer.current = setTimeout(() => setShakeId(null), 450);
        setMistakes((m) => m.map((v, i) => (i === slotIndex ? v + 1 : v)));
        const slotRect = slotRefs.current[slotIndex]?.getBoundingClientRect();
        const tileRect = tileRefs.current.get(tileId)?.getBoundingClientRect();
        if (slotRect && tileRect) {
          const generation = ++returningGeneration.current;
          returningRef.current = generation;
          setReturning({ tileId, fromX: slotRect.left + slotRect.width / 2, fromY: slotRect.top + slotRect.height / 2, toX: tileRect.left + tileRect.width / 2, toY: tileRect.top + tileRect.height / 2, started: false });
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(() => { if (returningRef.current === generation) setReturning((r) => (r ? { ...r, started: true } : r)); }));
          setTimeout(() => { if (returningRef.current === generation) { returningRef.current = null; setReturning(null); } }, 950);
        }
        if (!onWrong?.(tile.item.c, slotIndex)) sayFeedback('wrong', '再試一次');
      }
    },
    [done, placed, slots, tileById, onComplete, onWrong],
  );

  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      if (inputBlocked()) { interruptDrag(); return; }
      const next = { ...d, x: e.clientX, y: e.clientY };
      dragRef.current = next;
      setDrag(next);
    };
    const up = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      if (inputBlocked()) { interruptDrag(); return; }
      dragRef.current = null;
      setDrag(null);
      const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      if (dist < 8) {
        if (slots.length === 1 && !placed[0]) { tryPlace(d.tileId, 0); return; }
        setSelected((s) => (s === d.tileId ? null : d.tileId));
        return;
      }
      const rects = slotRefs.current.map((el) => el?.getBoundingClientRect() ?? null);
      tryPlace(d.tileId, hitSlot(e.clientX, e.clientY, rects));
    };
    const cancel = (e: PointerEvent) => {
      if (dragRef.current?.pointerId !== e.pointerId) return;
      dragRef.current = null;
      setDrag(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('lostpointercapture', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('lostpointercapture', cancel);
    };
  }, [drag !== null, tryPlace]); // eslint-disable-line react-hooks/exhaustive-deps

  const dragTile = drag ? tileById.get(drag.tileId) : null;

  return (
    <div className="tile-board">
      <div className="slots" role="group" aria-label="格子">
        {beforeSlots}
        {slots.map((s, i) => {
          const placedTile = placed[i] ? tileById.get(placed[i]!) : null;
          return (
            <div
              key={i}
              ref={(el) => {
                slotRefs.current[i] = el;
              }}
              className={`slot${placedTile ? ' slot-filled' : ''}`}
              data-testid="slot"
              data-index={i}
              data-expected={s.c}
              data-filled={placedTile ? 'true' : 'false'}
              style={{ width: slotSize, height: slotSize }}
              onPointerDown={(e) => {
                if (!inputBlocked() && e.isPrimary && e.button === 0 && !dragRef.current && selected) tryPlace(selected, i);
              }}
            >
              {placedTile ? (
                <Ruby item={placedTile.item} size={slotSize * 0.62} />
              ) : ghost ? (
                <span className="slot-ghost">
                  <Ruby item={s} size={slotSize * 0.62} showZhuyin={false} />
                </span>
              ) : null}
            </div>
          );
        })}
        {afterSlots}
      </div>
      {middle}
      <div className="tray" role="group" aria-label="字卡">
        {tiles.map((t) =>
          usedIds.has(t.id) ? (
            // 拿走的卡留空位，其他卡位置不動
            <span key={t.id} className="tile tile-placeholder" aria-hidden />
          ) : (
            <button
              key={t.id}
              type="button"
              className={`tile${shakeId === t.id ? ' tile-shake' : ''}${
                slots[hintIndex]?.c === t.item.c ? ' tile-hint' : ''
              }${selected === t.id ? ' tile-selected' : ''}${
                drag?.tileId === t.id ? ' tile-dragging-source' : ''
              }`}
              ref={(el) => { if (el) tileRefs.current.set(t.id, el); else tileRefs.current.delete(t.id); }}
              data-testid="tile"
              data-char={t.item.c}
              data-hint={slots[hintIndex]?.c === t.item.c ? 'true' : undefined}
              style={{ transform: `rotate(${t.rotate}deg)` }}
              aria-label={`字卡 ${t.item.c}`}
              onPointerDown={(e) => {
                if (inputBlocked() || !e.isPrimary || e.button !== 0 || dragRef.current) return;
                e.preventDefault();
                stopSaying(); returningRef.current = null; setReturning(null);
                const next = {
                  pointerId: e.pointerId,
                  tileId: t.id,
                  x: e.clientX,
                  y: e.clientY,
                  startX: e.clientX,
                  startY: e.clientY,
                };
                dragRef.current = next;
                setDrag(next);
              }}
            >
              <Ruby item={t.item} size={44} />
            </button>
          ),
        )}
      </div>
      {returning && tileById.get(returning.tileId) && (
        <div className="tile tile-floating tile-returning" data-testid="tile-returning"
          data-char={tileById.get(returning.tileId)!.item.c}
          style={{ left: returning.started ? returning.toX : returning.fromX, top: returning.started ? returning.toY : returning.fromY }}
          aria-hidden>
          <Ruby item={tileById.get(returning.tileId)!.item} size={44} />
        </div>
      )}
      {drag && dragTile && (
        <div
          className="tile tile-floating"
          style={{ left: drag.x, top: drag.y }}
          aria-hidden
        >
          <Ruby item={dragTile.item} size={44} />
        </div>
      )}
    </div>
  );
}

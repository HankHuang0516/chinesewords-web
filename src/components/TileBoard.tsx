import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { RubyChar } from '../data/types';
import { Ruby } from './Ruby';
import { sayFeedback, stopSaying } from '../speech/say';
import './tile-feedback.css';
import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';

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
  completed = false,
  onComplete,
  onWrong,
  hintAfter = 3,
  slotSize = 84,
  beforeSlots,
  afterSlots,
  middle,
  hideZhuyinLabel = false,
}: {
  slots: RubyChar[];
  tiles: Tile[];
  completed?: boolean;
  onComplete: () => void;
  /** 放錯時通知外面（測驗碎心、記錯題用）；回傳 true 表示外面已處理念話 */
  onWrong?: (tileChar: string, slotIndex: number, tileZhuyin: string | null) => boolean | void;
  /** 同一空格錯幾次後，該空格的正確字卡發光。 */
  hintAfter?: number;
  slotSize?: number;
  /** 格子列前後要一起排的內容（測驗的句子前後段） */
  beforeSlots?: ReactNode;
  afterSlots?: ReactNode;
  /** 格子列與字卡區之間（測驗的圖） */
  middle?: ReactNode;
  /** 看板 #906：小測驗注音隱藏時讀屏不洩注音；預設不影響其他頁。 */
  hideZhuyinLabel?: boolean;
}) {
  const [placed, setPlaced] = useState<(string | null)[]>(() => {
    if (!completed) return slots.map(() => null);
    const available = [...tiles];
    return slots.map(slot => {
      const index = available.findIndex(tile => tile.item.c === slot.c);
      return index < 0 ? null : available.splice(index, 1)[0].id;
    });
  });
  const [drag, setDrag] = useState<DragState | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [shake, setShake] = useState<{ tileId: string; alternate: boolean } | null>(null);
  const shakeSequence = useRef(false);
  const [hintIndex, setHintIndex] = useState(-1);
  const [mistakes, setMistakes] = useState<number[]>(() => slots.map(() => 0));
  const [done, setDone] = useState(completed);
  const completionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returningGeneration = useRef(0);
  useEffect(() => () => {
    if (completionTimer.current) clearTimeout(completionTimer.current);
    if (shakeTimer.current) clearTimeout(shakeTimer.current);
    ++returningGeneration.current;
  }, []);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tileRefs = useRef(new Map<string, HTMLButtonElement>());
  // 看板 #998：放錯的卡邊念邊慢慢移回原位；動畫期間鎖輸入防連點錯亂。
  const [returning, setReturning] = useState<{
    tileId: string; fromX: number; fromY: number; toX: number; toY: number; started: boolean;
  } | null>(null);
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
  const hintLetter = hintIndex >= 0 && !placed[hintIndex] ? slots[hintIndex]?.c : undefined;
  const suggestedTile = tiles.find(tile => tile.item.c === hintLetter && !usedIds.has(tile.id))?.id;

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
        setHintIndex((target) => target === slotIndex ? -1 : target);
        if (next.every(Boolean)) {
          setDone(true);
          completionTimer.current = setTimeout(onComplete, 400);
        }
      } else {
        shakeSequence.current = !shakeSequence.current;
        setShake({ tileId, alternate: shakeSequence.current });
        setSelected(null);
        if (shakeTimer.current) clearTimeout(shakeTimer.current);
        shakeTimer.current = setTimeout(() => setShake(null), 450);
        setMistakes((m) => m.map((v, i) => (i === slotIndex ? v + 1 : v)));
        if ((mistakes[slotIndex] ?? 0) + 1 >= hintAfter) setHintIndex(slotIndex);
        const slotRect = slotRefs.current[slotIndex]?.getBoundingClientRect();
        const tileRect = tileRefs.current.get(tileId)?.getBoundingClientRect();
        if (slotRect && tileRect) {
          const generation = ++returningGeneration.current;
          setReturning({
            tileId,
            fromX: slotRect.left + slotRect.width / 2,
            fromY: slotRect.top + slotRect.height / 2,
            toX: tileRect.left + tileRect.width / 2,
            toY: tileRect.top + tileRect.height / 2,
            started: false,
          });
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => requestAnimationFrame(() => {
              if (returningGeneration.current === generation) {
                setReturning((r) => (r ? { ...r, started: true } : r));
              }
            }));
          }
          setTimeout(() => { if (returningGeneration.current === generation) setReturning(null); }, 950);
        }
        if (!onWrong?.(tile.item.c, slotIndex, tile.item.z)) sayFeedback('wrong');
      }
    },
    [done, placed, slots, tileById, onComplete, onWrong, mistakes, hintAfter],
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
        // 看板 #998（Mac）：只有一個空格時點字卡直接放進去、馬上判對錯，
        // 不識字的小朋友不用先選再點格子；多空格維持選起來再點格子。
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
    <div className="tile-board" data-count={slots.length}>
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
                <Ruby item={placedTile.item} size={slotSize * 0.62} hideZhuyinLabel={hideZhuyinLabel} />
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
              className={`tile${shake?.tileId === t.id ? ` tile-shake${shake.alternate ? ' tile-shake-alternate' : ''}` : ''}${
                suggestedTile === t.id ? ' tile-hint' : ''
              }${selected === t.id ? ' tile-selected' : ''}${
                drag?.tileId === t.id ? ' tile-dragging-source' : ''
              }`}
              ref={(el) => { if (el) tileRefs.current.set(t.id, el); else tileRefs.current.delete(t.id); }}
              data-testid="tile"
              data-char={t.item.c}
              data-hint={suggestedTile === t.id ? 'true' : undefined}
              style={{ transform: `rotate(${t.rotate}deg)` }}
              aria-label={`字卡 ${t.item.c}`}
              onPointerDown={(e) => {
                if (inputBlocked() || !e.isPrimary || e.button !== 0 || dragRef.current) return;
                e.preventDefault();
                stopSaying(); ++returningGeneration.current; setReturning(null);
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
              <Ruby item={t.item} size={44} hideZhuyinLabel={hideZhuyinLabel} />
            </button>
          ),
        )}
      </div>
      {returning && tileById.get(returning.tileId) && (
        <div
          className="tile tile-floating tile-returning"
          data-testid="tile-returning"
          data-char={tileById.get(returning.tileId)!.item.c}
          style={{
            left: returning.started ? returning.toX : returning.fromX,
            top: returning.started ? returning.toY : returning.fromY,
          }}
          aria-hidden
        >
          <Ruby item={tileById.get(returning.tileId)!.item} size={44} hideZhuyinLabel={hideZhuyinLabel} />
        </div>
      )}
      {drag && dragTile && (
        <div
          className="tile tile-floating"
          style={{ left: drag.x, top: drag.y }}
          aria-hidden
        >
          <Ruby item={dragTile.item} size={44} hideZhuyinLabel={hideZhuyinLabel} />
        </div>
      )}
    </div>
  );
}

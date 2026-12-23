import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { RubyChar } from '../data/types';
import { Ruby } from './Ruby';
import { sayFeedback } from '../speech/say';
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
  onWrong?: (tileChar: string, slotIndex: number) => boolean | void;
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
  useEffect(() => () => {
    if (completionTimer.current) clearTimeout(completionTimer.current);
    if (shakeTimer.current) clearTimeout(shakeTimer.current);
  }, []);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dragRef = useRef<DragState | null>(null);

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
        if (!onWrong?.(tile.item.c, slotIndex)) sayFeedback('wrong');
      }
    },
    [done, placed, slots, tileById, onComplete, onWrong, mistakes, hintAfter],
  );

  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      const next = { ...d, x: e.clientX, y: e.clientY };
      dragRef.current = next;
      setDrag(next);
    };
    const up = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      dragRef.current = null;
      setDrag(null);
      const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      if (dist < 8) {
        // 輕點：選起來，再點格子放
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
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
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
                if (e.isPrimary && e.button === 0 && !dragRef.current && selected) tryPlace(selected, i);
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
              data-testid="tile"
              data-char={t.item.c}
              data-hint={suggestedTile === t.id ? 'true' : undefined}
              style={{ transform: `rotate(${t.rotate}deg)` }}
              aria-label={`字卡 ${t.item.c}`}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0 || dragRef.current) return;
                e.preventDefault();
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

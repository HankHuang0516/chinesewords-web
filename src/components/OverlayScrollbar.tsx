import { useEffect, useRef, useState } from 'react';
import './overlay-scrollbar.css';

// 看板 #178（Hank #131）：側邊不占位上下滑桿。
// fixed overlay、pointer-events: none，版面零位移、不擋邊緣按鈕點擊；
// 只在目前捲動容器真的可捲時顯示，thumb 長度/位置反映可視比例與進度。
// 拖曳：window capture 監聽，起點落在 thumb 附近且真的移動才接管捲動，
// 單純點擊照常穿透；觸控用可取消的 touchmove，避免瀏覽器把拖曳接管成原生捲動。
export function computeThumb(scrollHeight: number, clientHeight: number, scrollTop: number, trackHeight: number) {
  if (scrollHeight <= clientHeight + 1 || trackHeight <= 0) return null;
  const thumbHeight = Math.min(trackHeight, Math.max(48, (trackHeight * clientHeight) / scrollHeight));
  const maxScroll = scrollHeight - clientHeight;
  const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
  return { thumbHeight, thumbTop: progress * (trackHeight - thumbHeight), progress };
}

type ThumbState = { thumbHeight: number; thumbTop: number } | null;

export function OverlayScrollbar() {
  const [thumb, setThumb] = useState<ThumbState>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<Element | null>(null);
  const thumbRef = useRef<ThumbState>(null);
  thumbRef.current = thumb;

  useEffect(() => {
    let raf = 0;
    const docScroller = () => document.scrollingElement ?? document.documentElement;
    if (!activeRef.current) activeRef.current = docScroller();

    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        let el = activeRef.current;
        if (!el || !el.isConnected) el = docScroller();
        activeRef.current = el;
        const trackHeight = rootRef.current?.clientHeight ?? window.innerHeight - 20;
        const next = computeThumb(el.scrollHeight, el.clientHeight, el.scrollTop, trackHeight);
        setThumb((prev) => {
          if (!next && !prev) return prev;
          if (next && prev && Math.abs(next.thumbHeight - prev.thumbHeight) < 0.5 && Math.abs(next.thumbTop - prev.thumbTop) < 0.5) return prev;
          return next;
        });
      });
    };

    const onScroll = (event: Event) => {
      const target = event.target;
      if (target === document || target === document.documentElement || target === document.body) {
        activeRef.current = docScroller();
      } else if (target instanceof Element && target.scrollHeight > target.clientHeight + 1) {
        const overflowY = getComputedStyle(target).overflowY;
        if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') activeRef.current = target;
      }
      update();
    };
    const onHashChange = () => {
      activeRef.current = docScroller();
      update();
      window.setTimeout(update, 80);
      window.setTimeout(update, 350);
    };

    type Drag = { id: number; startY: number; startScroll: number; moved: boolean };
    let drag: Drag | null = null;
    let touchDrag: Drag | null = null;
    const startDrag = (id: number, x: number, y: number): Drag | null => {
      const current = thumbRef.current;
      const root = rootRef.current;
      if (!current || !root) return null;
      const thumbTop = root.getBoundingClientRect().top + current.thumbTop;
      if (x < window.innerWidth - 22 || y < thumbTop - 6 || y > thumbTop + current.thumbHeight + 6) return null;
      return { id, startY: y, startScroll: activeRef.current?.scrollTop ?? 0, moved: false };
    };
    const moveDrag = (gesture: Drag, y: number, cancelDefault: () => void) => {
      const el = activeRef.current;
      const current = thumbRef.current;
      const root = rootRef.current;
      if (!el || !el.isConnected || !current || !root) return;
      const dy = y - gesture.startY;
      if (!gesture.moved && Math.abs(dy) <= 3) return;
      gesture.moved = true;
      cancelDefault();
      const travel = Math.max(1, root.clientHeight - current.thumbHeight);
      const ratio = (el.scrollHeight - el.clientHeight) / travel;
      el.scrollTop = gesture.startScroll + dy * ratio;
      update();
    };
    const suppressNextClick = () => {
      const handler = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        window.removeEventListener('click', handler, true);
      };
      window.addEventListener('click', handler, true);
      window.setTimeout(() => window.removeEventListener('click', handler, true), 400);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0 || drag) return;
      drag = startDrag(event.pointerId, event.clientX, event.clientY);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      moveDrag(drag, event.clientY, () => event.preventDefault());
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (drag.moved && event.type === 'pointerup') suppressNextClick();
      drag = null;
    };

    // Keep taps and ordinary content swipes native. A non-passive touchmove
    // cancels native scrolling only when a touch started on the thumb and moved.
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches.length === 1 ? event.touches[0] : null;
      touchDrag = touch ? startDrag(touch.identifier, touch.clientX, touch.clientY) : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches.length === 1 ? event.touches[0] : null;
      if (!touch || !touchDrag || touch.identifier !== touchDrag.id) return;
      if (!event.cancelable) {
        touchDrag = null;
        return;
      }
      moveDrag(touchDrag, touch.clientY, () => event.preventDefault());
    };
    const onTouchEnd = () => { touchDrag = null; };

    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', update);
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointermove', onPointerMove, { capture: true, passive: false });
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerUp, true);
    window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    window.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
    window.addEventListener('touchend', onTouchEnd, true);
    window.addEventListener('touchcancel', onTouchEnd, true);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (document.body) resizeObserver?.observe(document.body);
    const mutationObserver = new MutationObserver((records) => {
      // 忽略滑桿自身 DOM 變動，避免自我觸發迴圈。
      if (records.some((record) => !(record.target instanceof Element && record.target.closest('.overlay-scrollbar')))) update();
    });
    if (document.body) mutationObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    const timer = window.setInterval(update, 600);
    update();
    window.setTimeout(update, 350);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', update);
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerUp, true);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('touchmove', onTouchMove, true);
      window.removeEventListener('touchend', onTouchEnd, true);
      window.removeEventListener('touchcancel', onTouchEnd, true);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div ref={rootRef} className="overlay-scrollbar" data-testid="overlay-scrollbar" aria-hidden="true">
      {thumb && (
        <>
          <div className="overlay-scrollbar-track" />
          <div
            className="overlay-scrollbar-thumb"
            data-testid="overlay-scrollbar-thumb"
            style={{ height: `${thumb.thumbHeight}px`, transform: `translateY(${thumb.thumbTop}px)` }}
          >
            <span className="overlay-scrollbar-grip" />
            <span className="overlay-scrollbar-grip" />
          </div>
        </>
      )}
    </div>
  );
}

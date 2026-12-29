import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';

// Chrome touch can deliver a valid pointer-up without a compatibility click.
// Give the native click priority; only if it never arrives, activate one
// motionless, still-visible tap. A navigation, scroll or new gesture cancels it.
const TAP_SLOP = 12;
const CLICK_GRACE_MS = 350;
type Tap = { id: number; x: number; y: number; sx: number; sy: number; button: HTMLButtonElement };

export function useSingleTouchActivation(enabled: boolean, activate: () => void) {
  const latest = useRef({ enabled, activate });
  latest.current = { enabled, activate };
  const claimed = useRef(false);
  const tap = useRef<Tap | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCleanup = useRef<(() => void) | null>(null);
  const invalidTouch = useRef(false);
  const pageHidden = useRef(false);
  const canInteract = () => !pageHidden.current && document.visibilityState !== 'hidden'
    && !phoneSideways() && !document.querySelector('dialog.orientation-notice[open]');

  function clearPending() {
    if (pending.current !== null) clearTimeout(pending.current);
    pending.current = null;
    pendingCleanup.current?.();
    pendingCleanup.current = null;
  }

  function claim() {
    clearPending();
    tap.current = null;
    if (!latest.current.enabled || claimed.current) return;
    claimed.current = true;
    latest.current.activate();
  }

  useEffect(() => () => { clearPending(); tap.current = null; }, [enabled]);
  useEffect(() => {
    // The fallback tap must not survive a suspended or unfocused page.
    const interrupt = () => {
      if (tap.current || pending.current !== null) invalidTouch.current = true;
      tap.current = null;
      clearPending();
    };
    // A second finger may begin anywhere, not just on the button.
    // It invalidates the original single-touch fallback before pointerup.
    const onOtherTouch = (event: globalThis.PointerEvent) => {
      if (tap.current && event.pointerType === 'touch' && event.pointerId !== tap.current.id) interrupt();
    };
    const onVisibility = () => { if (document.visibilityState === 'hidden') interrupt(); };
    const onPageHide = () => { pageHidden.current = true; interrupt(); };
    const onPageShow = () => { pageHidden.current = false; };
    const sideways = window.matchMedia?.(SIDEWAYS_QUERY);
    const onOrientation = () => { if (sideways?.matches) interrupt(); };
    sideways?.addEventListener?.('change', onOrientation);
    window.addEventListener('pointerdown', onOtherTouch, true);
    window.addEventListener('blur', interrupt);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      sideways?.removeEventListener?.('change', onOrientation);
      window.removeEventListener('pointerdown', onOtherTouch, true);
      window.removeEventListener('blur', interrupt);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    clearPending();
    tap.current = null;
    if (e.pointerType === 'touch' && !e.isPrimary) {
      invalidTouch.current = true;
      return;
    }
    invalidTouch.current = !canInteract();
    if (invalidTouch.current) return;
    if (!latest.current.enabled || claimed.current || e.pointerType !== 'touch' || !e.isPrimary || e.button !== 0) return;
    tap.current = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: window.scrollX, sy: window.scrollY, button: e.currentTarget };
  }

  function valid(e: PointerEvent<HTMLButtonElement>, t: Tap) {
    return e.pointerId === t.id && e.pointerType === 'touch' && e.isPrimary
      && Math.hypot(e.clientX - t.x, e.clientY - t.y) <= TAP_SLOP
      && Math.abs(window.scrollX - t.sx) <= 1 && Math.abs(window.scrollY - t.sy) <= 1;
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>) {
    const t = tap.current;
    if (t && (!canInteract() || !valid(e, t))) { tap.current = null; invalidTouch.current = true; }
  }

  function onPointerCancel() {
    if (tap.current) invalidTouch.current = true;
    tap.current = null;
    clearPending();
  }

  function onLostPointerCapture(e: PointerEvent<HTMLButtonElement>) {
    // Implicit capture is normally released after pointerup. At that point
    // tap is already cleared and the legitimate click fallback must survive.
    if (tap.current?.id !== e.pointerId) return;
    onPointerCancel();
  }

  function onPointerUp(e: PointerEvent<HTMLButtonElement>) {
    const t = tap.current;
    tap.current = null;
    if (!canInteract()) { invalidTouch.current = true; clearPending(); return; }
    if (!t || !latest.current.enabled || claimed.current) return;
    const inside = valid(e, t) && t.button.contains(document.elementFromPoint(e.clientX, e.clientY));
    if (!inside) { invalidTouch.current = true; return; }
    const x = e.clientX, y = e.clientY;
    // A later scroll/other touch indicates a new intent, not a missing click.
    const cancel = () => { invalidTouch.current = true; clearPending(); };
    window.addEventListener('scroll', cancel, { capture: true, passive: true });
    window.addEventListener('pointerdown', cancel, true);
    pendingCleanup.current = () => {
      window.removeEventListener('scroll', cancel, true);
      window.removeEventListener('pointerdown', cancel, true);
    };
    pending.current = setTimeout(() => {
      clearPending();
      if (!canInteract()) { invalidTouch.current = true; return; }
      if (t.button.isConnected && !t.button.disabled
        && Math.abs(window.scrollX - t.sx) <= 1 && Math.abs(window.scrollY - t.sy) <= 1
        && t.button.contains(document.elementFromPoint(x, y))) claim();
    }, CLICK_GRACE_MS);
  }

  function onClick(e: MouseEvent<HTMLButtonElement>) {
    if (!canInteract()) { invalidTouch.current = true; clearPending(); tap.current = null; return; }
    // A pointer gesture cancelled by movement/scroll must not become a tap.
    // Keyboard/assistive clicks (detail=0) and new mouse presses still work.
    if (invalidTouch.current && e.detail !== 0) { invalidTouch.current = false; return; }
    claim();
  }

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture, onClick };
}

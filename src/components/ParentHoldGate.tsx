import { useEffect, useRef, useState } from 'react';
import { Art } from '../art/Art';
import { ClayPanel } from './ClayPanel';
import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';
import './parent-hold.css';

export function ParentHoldGate({onOpen,onClose}: {onOpen: () => void;onClose: () => void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>();
  const [holding, setHolding] = useState(false);
  const pageHidden = useRef(false);
  const stop = () => { clearTimeout(timer.current); timer.current = undefined; setHolding(false); };
  const orientationBlocked = () => phoneSideways() || !!document.querySelector('dialog.orientation-notice[open]');
  const begin = () => {
    if (timer.current !== undefined || pageHidden.current || document.visibilityState !== 'visible' || orientationBlocked()) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      stop();
      if (pageHidden.current || document.visibilityState !== 'visible' || orientationBlocked()) return;
      onOpen();
    }, 2000);
  };
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const sideways = window.matchMedia?.(SIDEWAYS_QUERY);
    const onOrientation = () => { if (sideways?.matches) stop(); };
    sideways?.addEventListener?.('change', onOrientation);
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') stop();
    };
    const onPageHide = () => { pageHidden.current = true; stop(); };
    const onPageShow = () => { pageHidden.current = false; };
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      sideways?.removeEventListener?.('change', onOrientation);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('blur', stop);
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimeout(timer.current);
      timer.current = undefined;
      dialog?.close();
    };
  }, []);
  return (
    <dialog ref={ref} className="clay-support-dialog parent-hold-gate" aria-labelledby="parent-gate-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => {
        // 看板 #203：點 backdrop 或面板非按鈕區關閉，不誤觸底下。
        if (!(event.target as HTMLElement).closest('button, a')) { stop(); onClose(); }
      }}>
      <ClayPanel titleId="parent-gate-title" testId="parent-hold-panel">
        <h2 id="parent-gate-title">請爸爸媽媽長按 2 秒</h2>
        <div className="parent-hold-family">
          <Art id="ui/stage-skins/parent-character-left" decorative />
          <Art id="ui/stage-skins/parent-character-right" decorative />
        </div>
        <button type="button" data-testid="btn-parent-hold-modal" className={`parent-hold-big${holding ? ' holding' : ''}`}
          aria-label="長按 2 秒進家長頁"
          onPointerDown={event => { if (event.isPrimary && event.button === 0) begin(); }}
          onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop} onLostPointerCapture={stop} onBlur={stop}
          onKeyDown={event => {
            if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) begin(); }
          }}
          onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); stop(); } }}
          onContextMenu={event => event.preventDefault()}>
          <Art id="ui/stage-skins/parent-hold-disc" decorative />
          <Art id="ui/family" className="parent-hold-icon" decorative />
          {holding && <svg className="parent-hold-progress" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" pathLength="100" />
          </svg>}
        </button>
        <div className="clay-panel-actions"><button type="button" className="big-btn" onClick={onClose}>返回</button></div>
      </ClayPanel>
    </dialog>
  );
}

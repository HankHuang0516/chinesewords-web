import { useEffect, useRef, useState } from 'react';
import { SUPPORT_COPY, SUPPORT_LOCKED_NOTE, SUPPORT_LOGIN_HELP, SUPPORT_URL } from '../support/lesson-access';
import { payClick, paywallView } from '../support/events';
import { Art } from '../art/Art';
import { say, stopSaying } from '../speech/say';
import { ClayPanel } from './ClayPanel';

const HOLD_MS = 2000;

export function SupportPanel({ onClose, onConfirm, fromLockedLesson = false }: {
  onClose: () => void;
  onConfirm: () => void;
  /** 從鎖住的課點進來：先說這一課為什麼打不開。別的入口不顯示。 */
  fromLockedLesson?: boolean;
}) {
  const [returned, setReturned] = useState(false);
  const [hinted, setHinted] = useState(false);
  const requested = useRef(false);
  const foregroundFallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  // 看板 #383：面板每掛載一次送一次 paywall_view（ref guard，
  // StrictMode 開發模式 double-effect 也不重送）。
  const viewSent = useRef(false);
  useEffect(() => {
    if (!viewSent.current) {
      viewSent.current = true;
      paywallView();
    }
  }, []);
  const start = useRef<{ id: number | 'keyboard'; at: number } | null>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    const onReturn = () => {
      if (requested.current && document.visibilityState === 'visible' && document.hasFocus()) setReturned(true);
    };
    window.addEventListener('focus', onReturn);
    document.addEventListener('visibilitychange', onReturn);
    return () => {
      if (foregroundFallback.current !== null) clearTimeout(foregroundFallback.current);
      window.removeEventListener('focus', onReturn);
      document.removeEventListener('visibilitychange', onReturn);
      el?.close();
    };
  }, []);

  useEffect(() => {
    if (returned) confirmButton.current?.focus();
  }, [returned]);

  const close = () => { stopSaying(); onClose(); };

  const finish = (id: number | 'keyboard') => {
    const held = start.current;
    start.current = null;
    // Pointer/key release runs on a trusted user gesture and can safely open the link.
    if (!held || held.id !== id) return;
    if (performance.now() - held.at < HOLD_MS) {
      setHinted(true);
      say('請爸爸媽媽長按兩秒');
      return;
    }
    requested.current = true;
    // 看板 #383：長按成功、前往 Facebook 訂閱頁。
    payClick();
    window.open(SUPPORT_URL, '_blank', 'noopener,noreferrer');
    // Some browsers leave a newly opened tab in the background. Don't wait
    // forever for a focus event in that case.
    if (foregroundFallback.current !== null) clearTimeout(foregroundFallback.current);
    foregroundFallback.current = setTimeout(() => {
      if (document.visibilityState === 'visible' && document.hasFocus()) setReturned(true);
    }, 400);
  };

  return (
    <dialog ref={dialog} className="clay-support-dialog" aria-labelledby="support-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => {
        // 看板 #203：點 backdrop 或面板非按鈕區關閉（取消），modal 本身
        // 攔住底下畫面，不會誤觸；選擇仍只由按鈕/長按決定。
        if (!(event.target as HTMLElement).closest('button, a')) close();
      }}>
      <ClayPanel titleId="support-title" testId="support-panel">
        {returned ? <>
          <h2 id="support-title">加入兩隻小豬福利社了嗎？謝謝您的支持！</h2>
          <div className="clay-panel-actions">
            <button ref={confirmButton} type="button" className="big-btn big-btn-primary clay-support-action" onClick={onConfirm}><Art id="ui/star" decorative /> 我已加入，解鎖</button>
            <button type="button" className="big-btn clay-support-action" data-testid="support-reopen" onClick={() => setReturned(false)}><Art id="ui/family" decorative /> 再開訂閱頁</button>
            <button type="button" className="big-btn clay-support-action" onClick={close}><Art id="ui/stage-skins/back" decorative /> 還沒，先返回</button>
          </div>
        </> : <>
        <h2 id="support-title">給爸爸媽媽</h2>
        {fromLockedLesson && <p className="support-locked-note" data-testid="support-locked-note">{SUPPORT_LOCKED_NOTE.map((line) => <span key={line}>{line}</span>)}</p>}
        <p data-testid="support-copy">{SUPPORT_COPY}</p>
        <p data-testid="support-login-help" id="support-login-help">{SUPPORT_LOGIN_HELP}</p>
        <p id="support-hold-help" role="status">{hinted ? "請爸爸媽媽長按兩秒" : "請爸爸媽媽長按 2 秒"}</p>
        <div className="clay-panel-actions">
          <a className="big-btn big-btn-primary clay-support-action" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer"
            data-testid="support-external" aria-describedby="support-login-help support-hold-help"
            onClick={(event) => event.preventDefault()}
            onAuxClick={(event) => event.preventDefault()}
            onContextMenu={(event) => event.preventDefault()}
            onPointerDown={(event) => {
              if (event.isTrusted && event.isPrimary && event.button === 0) {
                start.current = { id: event.pointerId, at: performance.now() };
              }
            }}
            onPointerUp={(event) => { if (event.isTrusted) finish(event.pointerId); }}
            onPointerLeave={() => { start.current = null; }}
            onPointerCancel={() => { start.current = null; }}
            onBlur={() => { start.current = null; }}
            onKeyDown={(event) => {
              if (event.key !== ' ' && event.key !== 'Enter') return;
              event.preventDefault();
              if (event.isTrusted && !event.repeat) start.current = { id: 'keyboard', at: performance.now() };
            }}
            onKeyUp={(event) => {
              if (event.isTrusted && (event.key === ' ' || event.key === 'Enter')) {
                event.preventDefault();
                finish('keyboard');
              }
            }}><Art id="ui/family" decorative /> 查看兩隻小豬福利社</a>
          <button type="button" className="big-btn clay-support-action" onClick={close} autoFocus><Art id="ui/stage-skins/back" decorative /> 返回</button>
        </div>
        </>}
      </ClayPanel>
    </dialog>
  );
}

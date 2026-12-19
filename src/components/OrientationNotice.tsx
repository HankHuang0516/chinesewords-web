import { useEffect, useRef, useState } from 'react';
import { Art } from '../art/Art';
import { say, stopSaying } from '../speech/say';
import { ClayPanel } from './ClayPanel';
import './orientation-notice.css';

// 看板 #203：橫向提示屬強制對話（轉直才消失），點 backdrop 不關閉，保留。
const query = '(orientation: landscape) and (max-height: 499px)';
const copy = '請把手機轉直';

export function OrientationNotice() {
  const [sideways, setSideways] = useState(() => window.matchMedia(query).matches);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setSideways(mq.matches);
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    const el = dialog.current;
    if (!sideways || !el) return;
    el.showModal();
    stopSaying();
    const signal = setTimeout(() => say(copy), 90);
    return () => { clearTimeout(signal); stopSaying(); el.close(); };
  }, [sideways]);
  if (!sideways) return null;
  return (
    <dialog className="orientation-notice" ref={dialog} aria-labelledby="orientation-title"
      data-testid="orientation-notice" onCancel={event => event.preventDefault()}>
      <ClayPanel titleId="orientation-title" testId="orientation-panel">
        <Art id="ui/sprout" className="orientation-mascot" decorative />
        <h2 id="orientation-title">{copy}</h2>
        <button type="button" className="big-btn" onClick={() => say(copy)}>點我聽</button>
      </ClayPanel>
    </dialog>
  );
}

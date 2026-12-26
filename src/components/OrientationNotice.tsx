import { useEffect, useRef, useState } from 'react';
import { Art } from '../art/Art';
import { say, stopSaying } from '../speech/say';
import { SIDEWAYS_QUERY, phoneSideways, PORTRAIT_READY } from '../support/phone-sideways';
import { ClayPanel } from './ClayPanel';
import './orientation-notice.css';

// 跟國小認字寫字同一張提示：手機橫放（高度不到 500）時蓋住畫面，轉直才消失，點旁邊不關。
// 只蓋在上面，底下的畫面不卸載，轉直後還在原本那一頁、那一題、那一筆。
const copy = '請把手機轉直';

export function OrientationNotice() {
  const [sideways, setSideways] = useState(phoneSideways);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const mq = window.matchMedia?.(SIDEWAYS_QUERY);
    if (!mq) return;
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
    return () => {
      clearTimeout(signal);
      stopSaying();
      el.close();
      if (!phoneSideways()) window.dispatchEvent(new Event(PORTRAIT_READY));
    };
  }, [sideways]);
  if (!sideways) return null;
  return (
    <dialog className="orientation-notice" ref={dialog} aria-labelledby="orientation-title"
      data-testid="orientation-notice" onCancel={event => event.preventDefault()}
      // 連按兩次返回／Esc，瀏覽器會略過 cancel 直接關掉；還橫著就再打開。
      onClose={() => { if (phoneSideways() && dialog.current?.open === false) dialog.current.showModal(); }}>
      <ClayPanel titleId="orientation-title" testId="orientation-panel">
        <Art id="ui/sprout" className="orientation-mascot" decorative />
        <h2 id="orientation-title">{copy}</h2>
        <button type="button" className="big-btn" onClick={() => say(copy)}>點我聽</button>
      </ClayPanel>
    </dialog>
  );
}

import { useEffect, useRef, useState } from 'react';
import { CompanionStage } from './CompanionStage';
import { storageKey } from '../support/qa-mode';
import { phoneSideways } from '../support/phone-sideways';

// 看板 #118 B：實際遊玩 12 分鐘休息提醒。只算前景且有互動的時間
// （閒置逾 90 秒不計、切到背景不計），一天只提醒一次、不擋題、可關閉。
export const REST_AFTER_SECONDS = 12 * 60;

export function RestReminder() {
  const [show, setShow] = useState(false);
  const activeMs = useRef(0);
  const shownOn = useRef<string | null>(null);
  const clockDay = useRef(new Date().toDateString());
  useEffect(() => {
    // Monotonic time avoids crediting wall-clock jumps. Settle each real
    // foreground segment before changing visibility or renewing interaction.
    let lastTick = performance.now();
    let lastActive = lastTick;
    let visible = document.visibilityState === 'visible';
    // A late visible event cannot resume a page that has been hidden
    // until its pageshow arrives.
    let pageHidden = false;
    const settle = (now: number) => {
      const today = new Date().toDateString();
      let marker: string | null = null;
      try { marker = localStorage.getItem(storageKey('chinesewords-rest-shown')); } catch { /* 同頁記憶仍可用 */ }
      if (clockDay.current !== today &&
          (marker === clockDay.current || shownOn.current === clockDay.current)) {
        activeMs.current = 0;
        lastTick = now;
      }
      clockDay.current = today;
      if (marker === today || shownOn.current === today) {
        shownOn.current = today;
        activeMs.current = 0;
      } else if (visible) {
        // Only the part of this segment before the idle cutoff counts.
        activeMs.current += Math.max(0, Math.min(now, lastActive + 90_000) - lastTick);
      }
      lastTick = now;
      return today;
    };
    const active = () => {
      const now = performance.now();
      settle(now);
      lastActive = now;
    };
    const setVisible = (next: boolean) => {
      settle(performance.now());
      visible = next;
    };
    const visibility = () => setVisible(!pageHidden && document.visibilityState === 'visible');
    const hide = () => { pageHidden = true; setVisible(false); };
    const showPage = () => { pageHidden = false; visibility(); };
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, active, { passive: true }));
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', showPage);
    const timer = window.setInterval(() => {
      // Don't credit a segment if the visibility event hasn't arrived yet.
      if (document.visibilityState !== 'visible') {
        visible = false;
        lastTick = performance.now();
      }
      const today = settle(performance.now());
      if (!visible || shownOn.current === today) return;
      // Keep a completed round pending until the mandatory orientation notice releases the screen.
      if (phoneSideways() || document.querySelector('dialog.orientation-notice[open]')) return;
      if (activeMs.current >= REST_AFTER_SECONDS * 1000) {
        shownOn.current = today;
        activeMs.current = 0;
        try { localStorage.setItem(storageKey('chinesewords-rest-shown'), today); } catch { /* 本次仍顯示 */ }
        setShow(true);
      }
    }, 1000);
    return () => {
      window.clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, active));
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', showPage);
    };
  }, []);
  if (!show) return null;
  return (
    <>
      {/* 看板 #203：點提醒外消失；backdrop 攔住這一次點擊，不誤觸底下。 */}
      <button type="button" className="rest-backdrop" data-testid="rest-backdrop"
        aria-label="關閉休息提醒" onClick={() => setShow(false)} />
      <div className="rest-reminder" data-testid="rest-reminder" role="status"
        onClick={(event) => {
          // 點卡片非按鈕區也消失；夥伴/聆聽按鈕照常。
          if (!(event.target as HTMLElement).closest('button')) setShow(false);
        }}>
        <button type="button" className="rest-close" data-testid="rest-close" onClick={() => setShow(false)}>
          好，休息一下
        </button>
        <CompanionStage roles={['xiaoya']} category="rest" testId="rest-companions" />
      </div>
    </>
  );
}

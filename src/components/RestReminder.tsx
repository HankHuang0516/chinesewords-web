import { useEffect, useRef, useState } from 'react';
import { CompanionStage } from './CompanionStage';
import { storageKey } from '../support/qa-mode';

// 看板 #118 B：實際遊玩 12 分鐘休息提醒。只算前景且有互動的時間
// （閒置逾 90 秒不計、切到背景不計），一天只提醒一次、不擋題、可關閉。
export const REST_AFTER_SECONDS = 12 * 60;

export function RestReminder() {
  const [show, setShow] = useState(false);
  const seconds = useRef(0);
  const shownOn = useRef<string | null>(null);
  const clockDay = useRef(new Date().toDateString());
  const lastActive = useRef(Date.now());
  useEffect(() => {
    const active = () => { lastActive.current = Date.now(); };
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, active, { passive: true }));
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastActive.current > 90_000) return;
      // The page can stay open overnight, and another tab may already have
      // reminded today. Check the current day and latest marker, not only at mount.
      const today = new Date().toDateString();
      if (shownOn.current === today) return;
      try {
        const marker = localStorage.getItem(storageKey('chinesewords-rest-shown'));
        // A hidden/suspended tab might not have observed yesterday's marker
        // until today. Don't reuse the time from an already-consumed round.
        // If yesterday was not reminded, preserve its real active seconds.
        if (clockDay.current !== today && marker === clockDay.current) {
          seconds.current = 0;
        }
        if (marker === today) {
          shownOn.current = today;
          clockDay.current = today;
          seconds.current = 0;
          return;
        }
      } catch { /* 同頁記憶仍可用 */ }
      clockDay.current = today;
      seconds.current += 1;
      if (seconds.current >= REST_AFTER_SECONDS) {
        shownOn.current = today;
        seconds.current = 0;
        try { localStorage.setItem(storageKey('chinesewords-rest-shown'), today); } catch { /* 本次仍顯示 */ }
        setShow(true);
      }
    }, 1000);
    return () => { window.clearInterval(timer); events.forEach((e) => window.removeEventListener(e, active)); };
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

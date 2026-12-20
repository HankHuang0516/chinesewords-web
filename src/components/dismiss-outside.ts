import { useEffect, type RefObject } from 'react';

/**
 * 看板 #203：非強制提示/確認框點外消失，且不誤觸底下元件。
 * 在 capture 階段攔截第一次點外操作：消失提示，並吞掉這一次
 * pointerdown/click，底下按鈕不會被同一次點擊觸發；下一次點擊
 * 才正常操作底下畫面。點在提示內（含按鈕、summary）不攔。
 */
export function useDismissOutside(
  active: boolean,
  ref: RefObject<HTMLElement | null>,
  onDismiss: () => void,
) {
  useEffect(() => {
    if (!active) return;
    let suppressClickUntil = 0;
    const isOutside = (event: Event) => {
      const el = ref.current;
      if (!el || !(event.target instanceof Node) || el.contains(event.target)) return false;
      // modal dialog 開啟中（例：語音提示在支援面板開啟後才出現）：
      // dialog 內的操作（長按連結等）不是「點外」，不得攔截或吞掉。
      if (event.target instanceof Element && event.target.closest('dialog')) return false;
      return true;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!isOutside(event)) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClickUntil = Date.now() + 600;
      // 消失會卸載本 hook，隨後的 click 仍須吞掉，避免誤觸底下按鈕：
      // 另掛一個一次性 capture 攔截，不受 effect cleanup 影響。
      // WebKit 可能不為已取消的觸控送出 click；下一個 pointerdown
      // 是新操作，不能讓前一次留下的攔截吞掉它的 click。
      const clearGuard = () => {
        suppressClickUntil = 0;
        document.removeEventListener('click', swallow, true);
        document.removeEventListener('pointerdown', clearGuard, true);
        window.clearTimeout(timer);
      };
      const swallow = (click: MouseEvent) => {
        clearGuard();
        click.preventDefault();
        click.stopPropagation();
      };
      const timer = window.setTimeout(clearGuard, 700);
      document.addEventListener('click', swallow, true);
      document.addEventListener('pointerdown', clearGuard, true);
      onDismiss();
    };
    const onClick = (event: MouseEvent) => {
      if (Date.now() <= suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      // 鍵盤/輔助點擊沒有 pointerdown：點外同樣消失且不誤觸。
      if (event.detail === 0) return;
      if (!isOutside(event)) return;
      event.preventDefault();
      event.stopPropagation();
      onDismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [active, ref, onDismiss]);
}

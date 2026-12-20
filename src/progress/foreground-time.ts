/** Settle elapsed visible time at visibility changes, not whole timer ticks. */
export function trackForegroundTime(save: (seconds: number) => void): () => void {
  let started = document.visibilityState === 'visible' ? performance.now() : null;
  let remainder = 0;

  const settle = (continueTiming: boolean) => {
    const now = performance.now();
    if (started !== null) {
      const elapsed = remainder + Math.max(0, now - started);
      const seconds = Math.floor(elapsed / 1000);
      remainder = elapsed - seconds * 1000;
      if (seconds > 0) save(seconds);
    }
    started = continueTiming ? now : null;
  };
  const tick = () => {
    if (document.visibilityState === 'visible') settle(true);
  };
  let timer = window.setInterval(tick, 10_000);
  const visibility = () => {
    const visible = document.visibilityState === 'visible';
    settle(visible);
    if (visible) {
      // Align the next settle with the start of this foreground stretch.
      // Otherwise a timer phased from mount can first fire 9.8s after
      // returning to the foreground and credit only 9 of 10.2s.
      window.clearInterval(timer);
      timer = window.setInterval(tick, 10_000);
    }
  };
  const hide = () => settle(false);
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', visibility);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', hide);
    window.removeEventListener('pageshow', visibility);
  };
}

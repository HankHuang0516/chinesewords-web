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
  const visibility = () => settle(document.visibilityState === 'visible');
  const hide = () => settle(false);
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') visibility();
  }, 10_000);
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

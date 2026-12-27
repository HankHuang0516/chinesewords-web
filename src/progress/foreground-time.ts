/** Settle elapsed visible time at visibility changes, not whole timer ticks. */
export function trackForegroundTime(save: (seconds: number) => void): () => void {
  let started = document.visibilityState === 'visible' ? performance.now() : null;
  let remainder = 0;
  // pagehide can precede visibilitychange; do not restart the clock
  // from a still-visible DOM until the corresponding pageshow.
  let pageHidden = false;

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
    if (!pageHidden && document.visibilityState === 'visible') settle(true);
  };
  let timer = window.setInterval(tick, 10_000);
  const visibility = () => {
    const visible = !pageHidden && document.visibilityState === 'visible';
    settle(visible);
    if (visible) {
      // Align the next settle with the start of this foreground stretch.
      // Otherwise a timer phased from mount can first fire 9.8s after
      // returning to the foreground and credit only 9 of 10.2s.
      window.clearInterval(timer);
      timer = window.setInterval(tick, 10_000);
    }
  };
  const hide = () => { pageHidden = true; settle(false); };
  const show = () => { pageHidden = false; visibility(); };
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', show);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', hide);
    window.removeEventListener('pageshow', show);
  };
}

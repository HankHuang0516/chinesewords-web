/** 手機橫放：平板和電腦的高度都超過 500，不算。 */
export const SIDEWAYS_QUERY = '(orientation: landscape) and (max-height: 499px)';
export const phoneSideways = () => window.matchMedia?.(SIDEWAYS_QUERY).matches ?? false;

/** The notice releases its voice channel after closing, not at media-query change. */
export const PORTRAIT_READY = 'bpmf:portrait-ready';

/** Deliver an as-yet-unplayed prompt once the orientation overlay has closed.
 * Call the returned cancellation on question change or unmount. */
export function whenPortraitReady(run: () => void): () => void {
  const ready = () => !phoneSideways() && !document.querySelector('dialog.orientation-notice[open]');
  if (ready()) {
    run();
    return () => {};
  }
  const cancel = () => window.removeEventListener(PORTRAIT_READY, onReady);
  const onReady = () => {
    if (!ready()) return;
    cancel();
    run();
  };
  window.addEventListener(PORTRAIT_READY, onReady);
  return cancel;
}

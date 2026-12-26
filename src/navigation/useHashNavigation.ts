import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { stopSaying } from '../speech/say';

type Entry = { hash: string; index: number; session: string };
const currentHash = () => location.hash || '#/';

export function useHashNavigation<Route>(parse: () => Route, hashFor: (route: Route) => string, canLeave: () => boolean) {
  const [route, setRoute] = useState(parse);
  const [revision, setRevision] = useState(0);
  const active = useRef<Entry>({ hash: currentHash(), index: 0, session: Math.random().toString(36) });
  const stack = useRef(new Map<number, string>());
  const positions = useRef(new Map<number, number>());
  const reversing = useRef(false);
  // Traversals are asynchronous. Until the browser reports the landing,
  // repeated in-app clicks must not traverse from the same stale index.
  const pendingTraversal = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTraversal = () => {
    if (pendingTraversal.current !== null) clearTimeout(pendingTraversal.current);
    pendingTraversal.current = null;
  };
  const resetOnRestore = useRef<number | null>(null);
  // 看板 #122 (#32): after an in-app back that closes a learning screen,
  // seal the forward entries so browser back/forward cannot reopen it.
  const pendingSeal = useRef<{ index: number; hash: string } | null>(null);
  const startTraversal = (delta: number) => {
    pendingTraversal.current = setTimeout(() => {
      pendingTraversal.current = null;
      pendingSeal.current = null;
      resetOnRestore.current = null;
    }, 1000);
    try {
      history.go(delta);
    } catch {
      clearTraversal();
      pendingSeal.current = null;
      resetOnRestore.current = null;
    }
  };
  const previousHash = useRef('');
  const restore = useRef<number | null>(null);
  const restoring = useRef(false);
  const stopRestore = useRef<(() => void) | null>(null);
  const sameSession = (entry?: Entry) => entry?.session === active.current.session;
  const read = () => history.state?.chinesewordsNav as Entry | undefined;
  const apply = (entry: Entry, behavior: 'new' | 'restore') => {
    stopRestore.current?.();
    stopSaying();
    previousHash.current = active.current.hash;
    active.current = entry;
    restore.current = behavior === 'restore' ? positions.current.get(entry.index) ?? 0 : 0;
    setRoute(parse());
    setRevision(r => r + 1);
  };
  const write = (entry: Entry, replace: boolean) => {
    const update = replace ? history.replaceState.bind(history) : history.pushState.bind(history);
    update({ ...(history.state || {}), chinesewordsNav: entry }, '', entry.hash);
    stack.current.set(entry.index, entry.hash);
  };

  useEffect(() => {
    const oldRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    write(active.current, true);
    const savePosition = () => {
      if (currentHash() === active.current.hash && !reversing.current && !restoring.current) {
        positions.current.set(active.current.index, scrollY);
      }
    };
    const sync = () => {
      const from = active.current;
      const hash = currentHash();
      const entry = read();
      if (reversing.current && hash === from.hash) {
        reversing.current = false;
        return;
      }
      if (reversing.current) return;
      if (hash === from.hash) {
        // #126: sealed duplicate entry — browser back landed on the
        // original same-hash entry; pass through so one back reaches home.
        if (entry && entry.index < from.index) { history.back(); }
        return;
      }
      clearTraversal();
      if (!canLeave()) {
        pendingSeal.current = null;
        resetOnRestore.current = null;
        if (sameSession(entry) && entry!.index !== from.index) {
          reversing.current = true;
          history.go(from.index - entry!.index);
        } else {
          write(from, true);
        }
        return;
      }
      if (sameSession(entry) && entry!.hash === hash) {
        const reset = resetOnRestore.current === entry!.index;
        resetOnRestore.current = null;
        if (reset) positions.current.delete(entry!.index);
        apply(entry!, reset ? 'new' : 'restore');
        const seal = pendingSeal.current;
        pendingSeal.current = null;
        if (seal && seal.index === entry!.index && seal.hash === hash) {
          // Push a duplicate of the landed entry: this truncates the
          // forward stack (the closed stroke/word/sentence entries),
          // so neither browser back nor forward reopens them. The
          // duplicate takes the next index, matching its real
          // position in session history for later back traversals.
          const duplicate = { ...entry!, index: entry!.index + 1 };
          write(duplicate, false);
          active.current = duplicate;
        }
      } else {
        pendingSeal.current = null;
        resetOnRestore.current = null;
        // Direct hash edits and deep links were not pushed by the app.
        const fresh = { ...from, hash, index: from.index + 1 };
        write(fresh, true);
        positions.current.delete(fresh.index);
        apply(fresh, 'new');
      }
    };
    // A second physical click may arrive just after the first return has
    // already landed and the next screen exposes its own back button at the
    // same coordinates. Treat a short, co-located click burst as one return.
    let lastBack: { hash: string; at: number; x: number; y: number } | null = null;
    const backLabels = new Set(['回首頁', '回上一步', '回地圖', '返回', '返回上一步', '回選範圍']);
    const guardBackBurst = (event: MouseEvent) => {
      const button = event.target instanceof window.Element ? event.target.closest('button') : null;
      const label = (button?.getAttribute('aria-label') || button?.textContent || '').trim();
      if (!event.isTrusted || event.detail === 0 || !button || !backLabels.has(label)) {
        lastBack = null;
        return;
      }
      const next = { hash: active.current.hash, at: event.timeStamp, x: event.clientX, y: event.clientY };
      // Preserve consecutive legitimate learning steps (stroke → image →
      // map). Only prevent overshooting the map into the home screen.
      const mapExit = label === '回首頁' && /^#\/lesson\/bpmf-\d+$/.test(next.hash);
      if (mapExit && lastBack && lastBack.hash.startsWith(next.hash + '/') &&
          next.at - lastBack.at < 180 && Math.hypot(next.x - lastBack.x, next.y - lastBack.y) <= 16) {
        lastBack.at = next.at;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      lastBack = next;
    };
    window.addEventListener('click', guardBackBurst, true);
    window.addEventListener('scroll', savePosition, { passive: true });
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      clearTraversal();
      history.scrollRestoration = oldRestoration;
      window.removeEventListener('click', guardBackBurst, true);
      window.removeEventListener('scroll', savePosition);
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
    // Callbacks are app-level parsers and a stable guard reading a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (restore.current === null) return;
    const target = restore.current;
    restore.current = null;
    restoring.current = true;
    const applyScroll = () => window.scrollTo(0, target);
    applyScroll();
    const raf = requestAnimationFrame(applyScroll);
    const timers = [50, 150, 350].map(ms => setTimeout(applyScroll, ms));
    const done = setTimeout(() => { applyScroll(); stop(); }, 500);
    // Once the user takes over scrolling, delayed layout restoration must
    // not pull the viewport back or suppress their new scroll position.
    const inputOptions = { capture: true, passive: true };
    const scrollIntents = ['wheel', 'touchstart', 'pointerdown'] as const;
    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    const onKey = (event: KeyboardEvent) => { if (scrollKeys.has(event.key)) stop(); };
    let stopped = false;
    function stop() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      clearTimeout(done);
      scrollIntents.forEach(type => window.removeEventListener(type, stop, true));
      window.removeEventListener('keydown', onKey, true);
      restoring.current = false;
      if (stopRestore.current === stop) stopRestore.current = null;
    }
    stopRestore.current = stop;
    scrollIntents.forEach(type => window.addEventListener(type, stop, inputOptions));
    window.addEventListener('keydown', onKey, inputOptions);
    return stop;
  }, [revision]);

  const go = (target: Route, options: { back?: boolean; replace?: boolean; resetScroll?: boolean; seal?: boolean } = {}) => {
    const hash = hashFor(target);
    const from = active.current;
    if (hash === from.hash || reversing.current || pendingTraversal.current !== null) return;
    positions.current.set(from.index, scrollY);
    if (options.back) {
      for (let i = from.index - 1; i >= 0; i -= 1) {
        if (stack.current.get(i) === hash) {
          if (options.resetScroll) resetOnRestore.current = i;
          pendingSeal.current = options.seal ? { index: i, hash } : null;
          startTraversal(i - from.index);
          return;
        }
      }
    }
    if (!canLeave()) return;
    const replace = options.back || options.replace || false;
    const entry = { ...from, hash, index: replace ? from.index : from.index + 1 };
    positions.current.delete(entry.index);
    write(entry, replace);
    apply(entry, 'new');
    if (options.back && options.seal) {
      // No stack entry to traverse to (deep link): still truncate any
      // forward entries with a duplicate of the landed screen.
      const duplicate = { ...entry, index: entry.index + 1 };
      write(duplicate, false);
      active.current = duplicate;
    }
  };

  const priorEntry = stack.current.get(active.current.index - 1);
  const backOne = (fallback: Route) => {
    if (pendingTraversal.current !== null || reversing.current) return;
    if (priorEntry && priorEntry !== active.current.hash) startTraversal(-1);
    else go(fallback, { back: true });
  };
  return { route, go, backOne, priorEntry, previousHash: previousHash.current };
}

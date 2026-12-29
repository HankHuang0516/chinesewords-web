import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { stopSaying } from '../speech/say';
import { phoneSideways } from '../support/phone-sideways';
import { isBackBurst, type BackPress } from './back-burst';

type Entry = { hash: string; index: number; session: string };
const currentHash = () => location.hash || '#/';

export function useHashNavigation<Route>(parse: () => Route, hashFor: (route: Route) => string, canLeave: () => boolean) {
  const [route, setRoute] = useState(parse);
  const [revision, setRevision] = useState(0);
  const active = useRef<Entry>({ hash: currentHash(), index: 0, session: Math.random().toString(36) });
  const stack = useRef(new Map<number, string>());
  const positions = useRef(new Map<number, number>());
  const reversing = useRef(false);
  // Keep one asynchronous traversal in flight until its landing is observed.
  const pendingTraversal = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTraversal = () => {
    if (pendingTraversal.current !== null) clearTimeout(pendingTraversal.current);
    pendingTraversal.current = null;
  };
  const resetOnRestore = useRef<number | null>(null);
  // 看板 #122 (#32): after an in-app back that closes a learning screen,
  // seal the forward entries so browser back/forward cannot reopen it.
  const pendingSeal = useRef<{ index: number; hash: string } | null>(null);
  const pendingFallback = useRef<{ index: number; hash: string } | null>(null);
  const startTraversal = (delta: number) => {
    pendingTraversal.current = setTimeout(() => {
      pendingTraversal.current = null;
      pendingSeal.current = null;
      pendingFallback.current = null;
      resetOnRestore.current = null;
    }, 1000);
    try {
      history.go(delta);
    } catch {
      clearTraversal();
      pendingSeal.current = null;
      pendingFallback.current = null;
      resetOnRestore.current = null;
    }
  };
  const previousHash = useRef('');
  const restore = useRef<number | null>(null);
  const stopScrollRestore = useRef<(() => void) | null>(null);
  const sameSession = (entry?: Entry) => entry?.session === active.current.session;
  const read = () => history.state?.chinesewordsNav as Entry | undefined;
  const apply = (entry: Entry, behavior: 'new' | 'restore') => {
    stopScrollRestore.current?.();
    // Keep the mandatory rotation prompt alive while its screen is active.
    if (!phoneSideways() && !document.querySelector('dialog.orientation-notice[open]')) stopSaying();
    previousHash.current = active.current.hash;
    active.current = entry;
    restore.current = behavior === 'restore' ? positions.current.get(entry.index) ?? 0 : 0;
    setRoute(parse());
    setRevision(r => r + 1);
  };
  const write = (entry: Entry, replace: boolean) => {
    const update = replace ? history.replaceState.bind(history) : history.pushState.bind(history);
    try {
      update({ ...(history.state || {}), chinesewordsNav: entry }, '', entry.hash);
    } catch {
      // 看板 #600：WebKit 限制 history.replaceState/pushState 頻率
      // （100 次/10 秒，超過丟 SecurityError）。快速連續導航時 history
      // 條目寫不進去只是返回紀錄少一筆，不能讓例外擋住 apply()，
      // 否則 hash 已變、畫面卻停在上一頁。
    }
    if (!replace) {
      // A push also invalidates our records of the browser's forward entries.
      for (const index of stack.current.keys()) {
        if (index >= entry.index) {
          stack.current.delete(index);
          positions.current.delete(index);
        }
      }
    }
    stack.current.set(entry.index, entry.hash);
  };
  const seal = (entry: Entry) => {
    const duplicate = { ...entry, index: entry.index + 1 };
    write(duplicate, false);
    active.current = duplicate;
  };

  useEffect(() => {
    const oldRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    write(active.current, true);
    const savePosition = () => {
      if (currentHash() === active.current.hash && !reversing.current) {
        positions.current.set(active.current.index, scrollY);
      }
    };
    // 同一次連按的第一下；畫面返回鈕、瀏覽器返回、左緣滑返回共用。
    let firstBack: BackPress | null = null;
    // 封存的同頁紀錄會自動多退一格；時間仍算孩子按的那一下。
    let passThroughAt: number | null = null;
    let undoTimer: ReturnType<typeof setTimeout> | null = null;
    const clearUndo = () => {
      if (undoTimer !== null) clearTimeout(undoTimer);
      undoTimer = null;
    };
    const sync = (event?: Event) => {
      const from = active.current;
      const hash = currentHash();
      const entry = read();
      if (reversing.current && hash === from.hash) {
        clearUndo();
        reversing.current = false;
        return;
      }
      if (reversing.current) return;
      const fallback = pendingFallback.current;
      pendingFallback.current = null;
      if (fallback && sameSession(entry) && entry!.index === fallback.index && hash === from.hash) {
        // Retarget both halves of an existing sealed pair. Replacing only
        // the top entry would leave the exited screen just behind it.
        clearTraversal();
        const target = { ...entry!, hash: fallback.hash };
        positions.current.delete(target.index);
        write(target, true);
        apply(target, 'new');
        seal(target);
        return;
      }
      if (hash === from.hash) {
        // #126: sealed duplicate entry — browser back landed on the
        // original same-hash entry; pass through so one back reaches home.
        if (sameSession(entry) && entry!.index < from.index) { passThroughAt ??= event?.timeStamp ?? null; history.back(); }
        else if (sameSession(entry) && entry!.index > from.index) active.current = entry!;
        return;
      }
      // 畫面按鈕在 click 就判斷過；這裡只看瀏覽器返回和左緣滑返回。
      const browserBack = pendingTraversal.current === null && sameSession(entry) && entry!.index < from.index;
      clearTraversal();
      if (browserBack && event) {
        const press: BackPress = { hash: from.hash, at: passThroughAt ?? event.timeStamp };
        if (isBackBurst(firstBack, press)) {
          passThroughAt = null;
          // 瀏覽器已經退了，把歷史推回地圖；畫面一直停在地圖。
          reversing.current = true;
          undoTimer = setTimeout(() => {
            // 推不回去時改成跟著網址走，不可以讓後面的返回都失效。
            undoTimer = null;
            reversing.current = false;
            firstBack = null;
            sync();
          }, 1000);
          history.go(from.index - entry!.index);
          return;
        }
        firstBack = press;
      }
      passThroughAt = null;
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
        const pending = pendingSeal.current;
        pendingSeal.current = null;
        // Pushing the pair truncates the closed learning entries ahead.
        if (pending && pending.index === entry!.index && pending.hash === hash) seal(entry!);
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
    // 第二下按到地圖自己的「回首頁」時，第一下已經回到地圖了，只能在這裡擋。
    // 課內一步一步返回不受影響。
    const backLabels = new Set(['回首頁', '回上一步', '回地圖', '返回', '返回上一步', '回選範圍']);
    const guardBackBurst = (event: MouseEvent) => {
      const button = event.target instanceof window.Element ? event.target.closest('button') : null;
      const label = (button?.getAttribute('aria-label') || button?.textContent || '').trim();
      if (!event.isTrusted || event.detail === 0 || !button || !backLabels.has(label)) {
        firstBack = null;
        return;
      }
      const press: BackPress = { hash: active.current.hash, at: event.timeStamp, point: { x: event.clientX, y: event.clientY } };
      if (label === '回首頁' && isBackBurst(firstBack, press)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      firstBack = press;
    };
    window.addEventListener('click', guardBackBurst, true);
    window.addEventListener('scroll', savePosition, { passive: true });
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      clearTraversal();
      clearUndo();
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
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;
    const scrollIntents = ['wheel', 'touchstart', 'pointerdown'] as const;
    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    const onKey = (event: KeyboardEvent) => { if (scrollKeys.has(event.key)) stop(); };
    function stop() {
      if (stopped) return;
      stopped = true;
      if (timer !== null) clearTimeout(timer);
      timer = null;
      scrollIntents.forEach(type => window.removeEventListener(type, stop, true));
      window.removeEventListener('keydown', onKey, true);
      if (stopScrollRestore.current === stop) stopScrollRestore.current = null;
    }
    const attempt = () => {
      if (stopped) return;
      timer = null;
      window.scrollTo(0, target);
      if (Math.abs(scrollY - target) > 1 && tries++ < 40) timer = setTimeout(attempt, 50);
      else stop();
    };
    // A pending layout retry must yield to user input, route changes and
    // unmount. Stop listening as soon as restoration finishes or expires.
    const inputOptions = { capture: true, passive: true };
    stopScrollRestore.current = stop;
    scrollIntents.forEach(type => window.addEventListener(type, stop, inputOptions));
    window.addEventListener('keydown', onKey, inputOptions);
    attempt();
    return stop;
  }, [revision]);

  const go = (target: Route, options: { back?: boolean; replace?: boolean; resetScroll?: boolean; seal?: boolean } = {}) => {
    const hash = hashFor(target);
    const from = active.current;
    if (hash === from.hash || reversing.current || pendingFallback.current || pendingTraversal.current !== null) return;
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
    const sealBack = options.back && options.seal;
    if (sealBack && stack.current.get(from.index - 1) === from.hash) {
      pendingFallback.current = { index: from.index - 1, hash };
      startTraversal(-1);
      return;
    }
    const browserNavigation = (window as Window & { navigation?: { canGoForward: boolean } }).navigation;
    const hasForward = browserNavigation?.canGoForward ?? stack.current.has(from.index + 1);
    const replace = options.back || options.replace || false;
    const entry = { ...from, hash, index: replace ? from.index : from.index + 1 };
    positions.current.delete(entry.index);
    write(entry, replace);
    apply(entry, 'new');
    // Cold deep links without forward history only need replacement.
    if (sealBack && hasForward) seal(entry);
  };

  const priorEntry = stack.current.get(active.current.index - 1);
  const backOne = (fallback: Route) => {
    if (pendingTraversal.current !== null || reversing.current) return;
    if (priorEntry && priorEntry !== active.current.hash) startTraversal(-1);
    else go(fallback, { back: true });
  };
  return { route, go, backOne, priorEntry, previousHash: previousHash.current };
}

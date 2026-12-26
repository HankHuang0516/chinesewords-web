import { afterEach, describe, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BACK_BURST_MS, isBackBurst } from '../src/navigation/back-burst';
import { useHashNavigation } from '../src/navigation/useHashNavigation';

vi.mock('../src/speech/say', () => ({ stopSaying: vi.fn() }));

const MAP = '#/lesson/bpmf-01', STEP = `${MAP}/char/1`, HOME = '#/';
let dom: JSDOM | undefined;
let root: Root | undefined;
let nav: ReturnType<typeof useHashNavigation<string>>;
let clock = 0;   // 每一下的時間由測試指定，不靠機器快慢
const text = () => document.querySelector('main')!.textContent;
// jsdom history traversal is asynchronous (including the app's corrective
// go/back calls). Fixed wall-clock sleeps can expire before a queued event.
// Wait for each requested traversal, not for an expected route/hash result.
let pendingTraversals = 0;
const settle = () => act(async () => {
  const until = Date.now() + 1000;
  while (pendingTraversals > 0 && Date.now() < until) {
    await new Promise<void>(resolve => { setTimeout(resolve, 1); });
  }
  expect(pendingTraversals, 'history traversal did not finish').toBe(0);
});

function Screen() {
  nav = useHashNavigation(() => location.hash || HOME, (hash: string) => hash, () => true);
  const at = nav.route;
  return React.createElement(React.Fragment, null,
    React.createElement('main', null, at),
    at !== HOME && React.createElement('button', {
      'aria-label': at === MAP ? '回首頁' : '回上一步',
      onClick: () => nav.go(at === MAP ? HOME : MAP, { back: true, seal: true }),
    }));
}

async function openStep(traversalDelay = 0) {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/#/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  const win = dom.window as unknown as Window & typeof globalThis;
  pendingTraversals = 0;
  // Register before the hook. Its popstate handler may enqueue another
  // traversal during the same event (sealed-entry passthrough or undo).
  win.addEventListener('popstate', () => { pendingTraversals--; });
  const go = win.history.go.bind(win.history);
  const back = win.history.back.bind(win.history);
  const traverse = (operation: () => void) => {
    pendingTraversals++;
    if (traversalDelay) win.setTimeout(operation, traversalDelay);
    else operation();
  };
  win.history.go = (delta) => traverse(() => go(delta));
  win.history.back = () => traverse(back);
  for (const key of ['document', 'navigator', 'history', 'location', 'HTMLElement', 'Element', 'Event', 'PopStateEvent'] as const) vi.stubGlobal(key, win[key]);
  vi.stubGlobal('window', win);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('requestAnimationFrame', win.requestAnimationFrame.bind(win));
  vi.stubGlobal('cancelAnimationFrame', win.cancelAnimationFrame.bind(win));
  win.scrollTo = (() => {}) as typeof win.scrollTo;
  // 真的瀏覽器會給可信的點擊；jsdom 不會，所以把守門函式收到的事件補成可信。
  const add = win.addEventListener.bind(win) as (...args: unknown[]) => void;
  win.addEventListener = ((type: string, fn: (event: unknown) => void, options: unknown) => {
    if (type !== 'click' && type !== 'popstate' && type !== 'hashchange') { add(type, fn, options); return; }
    add(type, (event: MouseEvent) => fn(new Proxy(event, { get: (target, key) => {
      if (key === 'timeStamp') return clock;
      if (key === 'isTrusted') return true;
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    } })), options);
  }) as typeof win.addEventListener;
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(Screen)));
  act(() => nav.go(MAP));
  act(() => nav.go(STEP));
  expect(text()).toBe(STEP);
}

type Way = '畫面返回鈕' | '瀏覽器或左緣滑返回';
async function back(way: Way, at: number) {
  clock = at;
  if (way === '瀏覽器或左緣滑返回') act(() => history.back());
  else act(() => { document.querySelector('button')!.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: 40, clientY: 40 })); });
  await settle();
}

afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined; dom?.window.close(); dom = undefined;
  vi.unstubAllGlobals();
});

const ways: Way[] = ['畫面返回鈕', '瀏覽器或左緣滑返回'];
describe('課內頁連按兩下返回', () => {
  for (const first of ways) for (const second of ways) {
    for (const gap of [100, 200, 290]) {
      test(`${first}→${second}，隔 ${gap} 毫秒：留在地圖，之後還能返回`, async () => {
        await openStep();
        await back(first, 1000);
        expect(text()).toBe(MAP);
        await back(second, 1000 + gap);
        expect(text()).toBe(MAP);
        expect(location.hash).toBe(MAP);
        // 擋掉一下之後，下一次返回（兩種都要）照常走，不會卡住。
        await back(first, 1000 + BACK_BURST_MS + 1);
        expect(text()).toBe(HOME);
        expect(location.hash).toBe(HOME);
      });
    }
    test(`${first}→${second}，隔 350 毫秒：算兩次，回到首頁`, async () => {
      await openStep();
      await back(first, 1000);
      await back(second, 1350);
      expect(text()).toBe(HOME);
      expect(location.hash).toBe(HOME);
    });
  }
  test('歷史事件延遲 75 毫秒：連按留在地圖、刻意返回仍可回首頁', async () => {
    await openStep(75);
    await back('畫面返回鈕', 1000);
    expect(text()).toBe(MAP);
    expect(location.hash).toBe(MAP);
    await back('瀏覽器或左緣滑返回', 1100);
    expect(text()).toBe(MAP);
    expect(location.hash).toBe(MAP);
    await back('畫面返回鈕', 1350);
    expect(text()).toBe(HOME);
    expect(location.hash).toBe(HOME);
  });
  test('一直連按：從第一下算起滿 0.3 秒就放行，不會越擋越久', async () => {
    await openStep();
    await back('畫面返回鈕', 1000);
    await back('畫面返回鈕', 1140);
    await back('瀏覽器或左緣滑返回', 1280);
    expect(text()).toBe(MAP);
    await back('畫面返回鈕', 1420);
    expect(text()).toBe(HOME);
  });
  test('被擋的那次推不回地圖時，1 秒內改跟著網址走，返回不會失效', async () => {
    await openStep();
    await back('瀏覽器或左緣滑返回', 1000);
    history.go = () => {};
    await back('瀏覽器或左緣滑返回', 1200);
    expect(text()).toBe(MAP);
    await act(() => new Promise<void>(resolve => { setTimeout(resolve, 1050); }));
    expect(text()).toBe(HOME);
    act(() => nav.go(MAP));
    expect(text()).toBe(MAP);
  });
});

test('門檻是 300 毫秒；別的位置、別課、課內換步驟都不算連按', () => {
  const first = { hash: STEP, at: 0, point: { x: 40, y: 40 } };
  expect(isBackBurst(first, { hash: MAP, at: 299, point: { x: 50, y: 40 } })).toBe(true);
  expect(isBackBurst(first, { hash: MAP, at: 300, point: { x: 40, y: 40 } })).toBe(false);
  expect(isBackBurst(first, { hash: MAP, at: 100, point: { x: 90, y: 40 } })).toBe(false);
  expect(isBackBurst(first, { hash: '#/lesson/bpmf-02', at: 100 })).toBe(false);
  expect(isBackBurst(first, { hash: STEP, at: 100 })).toBe(false);
  expect(isBackBurst(null, { hash: MAP, at: 100 })).toBe(false);
});

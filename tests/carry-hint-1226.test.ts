// 拼詞、拼句的示範小手（2026-12-26）：從第一張字卡走到第一個格子；老師說話時不搶、播兩次就收、孩子一碰就收。
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { GestureGuide } from '../src/components/GestureGuide';
import { isSaying, say, stopSaying } from '../src/speech/say';

let dom: JSDOM;
let root: Root;
let seen: string[];
let utterance: { onend?: () => void } | undefined;
const hand = () => document.querySelector<HTMLElement>('[data-testid="carry-hint"]');
const later = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const untilHand = async () => { for (let i = 0; i < 30 && !hand(); i++) await later(100); expect(hand()).not.toBeNull(); };

beforeEach(async () => {
  vi.useFakeTimers();
  seen = []; utterance = undefined;
  dom = new JSDOM(`<div class="slots"><div class="slot" data-testid="slot" data-index="0" data-box="300,100"></div></div>
    <div class="tray"><button class="tile" data-box="50,500"></button><button class="tile" data-box="150,500"></button></div><div id="root"></div>`,
  { url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  const win = dom.window as any;
  win.Element.prototype.getBoundingClientRect = function (this: Element) {
    const [x, y] = (this.getAttribute('data-box') ?? '0,0').split(',').map(Number);
    const size = this.hasAttribute('data-box') ? 80 : 0;
    return { left: x, top: y, right: x + size, bottom: y + size, width: size, height: size, x, y };
  };
  win.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  win.speechSynthesis = { cancel: () => {}, getVoices: () => [{ lang: 'zh-TW', name: 'Mei-Jia' }], speak: (u: typeof utterance) => { utterance = u; } };
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Event', 'getComputedStyle']) vi.stubGlobal(key, key === 'window' ? win : win[key]);
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
  vi.stubGlobal('Audio', undefined);
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => setTimeout(run, 16));
  vi.stubGlobal('cancelAnimationFrame', clearTimeout);
  vi.stubGlobal('fetch', async () => ({ ok: false }));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  root = createRoot(document.getElementById('root')!);
});
afterEach(async () => {
  await act(async () => root.unmount());
  stopSaying();
  dom.window.close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const show = () => act(async () => root.render(React.createElement(GestureGuide, {
  guideKey: 'k', kind: 'drag', caption: '', avoid: true, fromSelector: '.tray .tile', toSelector: '[data-testid="slot"][data-index="0"]',
  onSeen: (key: string) => { seen.push(key); },
})));

test('從第一張字卡的正中間走到第一個格子的正中間，播兩次就不再出現', async () => {
  await show();
  await untilHand();
  expect([hand()!.style.left, hand()!.style.top]).toEqual(['90px', '540px']);
  expect([hand()!.style.getPropertyValue('--dx'), hand()!.style.getPropertyValue('--dy')]).toEqual(['250px', '-400px']);
  await later(3600);
  expect(hand()).toBeNull();
  await untilHand();
  await later(3600);
  await later(20_000);
  expect(hand()).toBeNull();
});

test('老師還在說話就等，說完安靜一下才示範', async () => {
  say('把字卡拖進空格');
  await show();
  await later(3000);
  expect(utterance).toBeDefined();
  expect(isSaying()).toBe(true);
  expect(hand()).toBeNull();
  utterance!.onend!();
  expect(isSaying()).toBe(false);
  await untilHand();
});

test('孩子一碰就收掉，也不再播', async () => {
  await show();
  await untilHand();
  await act(async () => { window.dispatchEvent(new window.Event('pointerdown', { bubbles: true })); });
  await later(1000);
  expect(seen).toEqual(['k']);
  await act(async () => root.render(null));
  expect(hand()).toBeNull();
});

test('動畫長度和收掉的時間一樣，最後一格完全看不見', () => {
  const css = readFileSync(new URL('../src/components/gesture-guide.css', import.meta.url), 'utf8');
  const tsx = readFileSync(new URL('../src/components/CarryHint.tsx', import.meta.url), 'utf8');
  expect(tsx).toContain('RUN_MS = 3600');
  for (const name of ['gesture-carry', 'gesture-carry-still']) {
    expect(css).toMatch(new RegExp(`animation: ${name} 3\\.6s`));
    expect(css.split(`@keyframes ${name} {`)[1].split('\n}')[0]).toMatch(/100% \{[^}]*opacity: 0; \}\s*$/);
  }
});

// 國小版「請把手機轉直」三個小毛病（2026-12-26）：小芽苗縮成一行字高、連按兩次返回／Esc 會關掉、課文聲音蓋過提示。
import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { OrientationNotice } from '../src/components/OrientationNotice';
import { ROTATE_NOTICE } from '../src/support/phone-sideways';
import { say, sayFeedback, stopSaying } from '../src/speech/say';

const NOTICE = ROTATE_NOTICE;
let dom: JSDOM | undefined;
let root: Root | undefined;
let sideways = true;
const spoken: string[] = [];

function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  const win = dom.window as any;
  win.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  win.HTMLDialogElement.prototype.close = function () { this.open = false; };
  win.matchMedia = (query: string) => ({
    get matches() { return sideways && query.includes('landscape'); },
    addEventListener: () => {}, removeEventListener: () => {},
  });
  win.speechSynthesis = { cancel: () => {}, getVoices: () => [{ lang: 'zh-TW', name: 'Mei-Jia' }], speak: (u: { text: string }) => { spoken.push(u.text); } };
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Event']) vi.stubGlobal(key, key === 'window' ? win : win[key]);
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
  vi.stubGlobal('Audio', undefined);
  vi.stubGlobal('fetch', async () => ({ ok: false }));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
}
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 130)); });

afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  if (dom) stopSaying();
  dom?.window.close();
  root = undefined; dom = undefined; sideways = true; spoken.length = 0;
  vi.unstubAllGlobals();
});

test('瀏覽器把提示關掉時，還橫著就再打開；轉直了就不再打開', async () => {
  open();
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(OrientationNotice)));
  const notice = document.querySelector<HTMLDialogElement>('[data-testid="orientation-notice"]')!;
  const browserClose = () => act(async () => { notice.open = false; notice.dispatchEvent(new Event('close')); });
  expect(notice.open).toBe(true);
  expect(notice.querySelector('h2')!.textContent).toBe(NOTICE);
  await browserClose();
  expect(notice.open).toBe(true);
  sideways = false;
  await browserClose();
  expect(notice.open).toBe(false);
});

test('橫著時只念「請把手機轉直」，題目和鼓勵的話都不蓋過去；轉直後照常念', async () => {
  open();
  say(NOTICE);
  await settle();
  say('把字卡拖進空格');
  sayFeedback('wrong');
  await settle();
  expect(spoken).toEqual([NOTICE]);
  sideways = false;
  say('把字卡拖進空格');
  await settle();
  expect(spoken).toEqual([NOTICE, '把字卡拖進空格']);
});

test('小芽苗的大小要贏過 .art-slot 的一行字高', () => {
  const css = readFileSync(new URL('../src/components/orientation-notice.css', import.meta.url), 'utf8');
  expect(css).toMatch(/\.orientation-notice \.orientation-mascot \{[^}]*height: min\(112px, 24dvh\)/);
});

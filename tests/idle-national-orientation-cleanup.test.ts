// 國小版「請把手機轉直」三個小毛病（2026-12-26）：小芽苗縮成一行字高、連按兩次返回／Esc 會關掉、課文聲音蓋過提示。
import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ROTATE_NOTICE } from '../src/support/phone-sideways';
import { say, stopSaying } from '../src/speech/say';

import { usePromptSpeech } from '../src/speech/usePromptSpeech';
import { defaultSettings, SettingsContext, setCurrentSettings } from '../src/settings/settings';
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
  setCurrentSettings(defaultSettings());
  root = undefined; dom = undefined; sideways = true; spoken.length = 0;
  vi.unstubAllGlobals();
});


function Prompt() {
  usePromptSpeech('question-1', '把字卡拖進空格');
  return null;
}

test('橫放通知已播放，聽音題目 StrictMode 掛載清理不得中止通知', async () => {
  open();
  say(NOTICE);
  await settle();
  expect(spoken).toEqual([NOTICE]);
  const cancel = vi.spyOn(window.speechSynthesis, 'cancel');
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(React.StrictMode, null, React.createElement(Prompt))));
  expect(spoken).toEqual([NOTICE]);
  expect(cancel).not.toHaveBeenCalled();
});

test('提示視窗未關閉前，轉直媒體事件與題目卸載不能中止通知', async () => {
  open();
  say(NOTICE);
  await settle();
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(Prompt)));
  const dialog = document.createElement('dialog');
  dialog.className = 'orientation-notice';
  dialog.open = true;
  document.body.append(dialog);
  sideways = false;
  const cancel = vi.spyOn(window.speechSynthesis, 'cancel');
  await act(async () => root!.render(null));
  expect(cancel).not.toHaveBeenCalled();
});

test('直放已播題目，卸載仍立即停止', async () => {
  open();
  sideways = false;
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(Prompt)));
  await settle();
  expect(spoken).toEqual(['把字卡拖進空格']);
  const cancel = vi.spyOn(window.speechSynthesis, 'cancel');
  await act(async () => root!.render(null));
  expect(cancel).toHaveBeenCalledTimes(1);
});

test('橫放仍要尊重明確關語音', async () => {
  open();
  say(NOTICE);
  await settle();
  root = createRoot(document.getElementById('root')!);
  const render = async (voice: boolean) => {
    const settings = { ...defaultSettings(), voice };
    setCurrentSettings(settings);
    await act(async () => root!.render(React.createElement(SettingsContext.Provider, { value: settings }, React.createElement(Prompt))));
  };
  await render(true);
  const cancel = vi.spyOn(window.speechSynthesis, 'cancel');
  await render(false);
  expect(cancel).toHaveBeenCalledTimes(1);
});

import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { defaultSettings, SettingsContext, setCurrentSettings } from '../src/settings/settings';
import { usePromptSpeech } from '../src/speech/usePromptSpeech';
import { preparePromptSpeech, say, stopSaying } from '../src/speech/say';
import { whenPortraitReady } from '../src/support/phone-sideways';

vi.mock('../src/speech/say', () => ({
  say: vi.fn(), stopSaying: vi.fn(), preparePromptSpeech: vi.fn(),
}));
vi.mock('../src/support/phone-sideways', () => ({ whenPortraitReady: vi.fn() }));

let dom: JSDOM;
let root: Root;
let portrait = true;
let release: (() => void)[] = [];
function Prompt({ id }: { id: string }) {
  usePromptSpeech(id, id, true);
  return null;
}
async function render(id: string, voice: boolean) {
  const settings = { ...defaultSettings(), voice };
  setCurrentSettings(settings);
  await act(async () => root.render(
    React.createElement(SettingsContext.Provider, { value: settings }, React.createElement(Prompt, { id })),
  ));
}
beforeEach(() => {
  dom = new JSDOM('<div id="root"></div>');
  vi.stubGlobal('window', dom.window);
  vi.stubGlobal('document', dom.window.document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.clearAllMocks();
  portrait = true;
  release = [];
  vi.mocked(whenPortraitReady).mockImplementation(run => {
    let cancelled = false;
    if (portrait) run();
    else release.push(() => { if (!cancelled) run(); });
    return () => { cancelled = true; };
  });
  root = createRoot(document.getElementById('root')!);
});
afterEach(async () => {
  await act(async () => root.unmount());
  dom.window.close();
  setCurrentSettings(defaultSettings());
  vi.unstubAllGlobals();
});
test('關閉再開啟不重念目前題目，換下一題照常讀', async () => {
  await render('第一題', true);
  expect(vi.mocked(say).mock.calls).toEqual([['第一題']]);
  await render('第一題', false);
  expect(stopSaying).toHaveBeenCalled();
  await render('第一題', true);
  expect(vi.mocked(say).mock.calls).toEqual([['第一題']]);
  expect(vi.mocked(preparePromptSpeech).mock.calls).toEqual([['第一題']]);
  await render('第二題', true);
  expect(vi.mocked(say).mock.calls).toEqual([['第一題'], ['第二題']]);
});
test('語音關閉時進題，開語音不自動念同題；換題才讀', async () => {
  await render('第一題', false);
  await render('第一題', true);
  expect(say).not.toHaveBeenCalled();
  expect(preparePromptSpeech).not.toHaveBeenCalled();
  await render('第二題', true);
  expect(vi.mocked(say).mock.calls).toEqual([['第二題']]);
});
test('尚在等待轉直的題目關閉再開語音，不重新掛上自動播放', async () => {
  portrait = false;
  await render('第一題', true);
  await render('第一題', false);
  await render('第一題', true);
  portrait = true;
  release.forEach(run => run());
  expect(say).not.toHaveBeenCalled();
  await render('第二題', true);
  expect(vi.mocked(say).mock.calls).toEqual([['第二題']]);
});

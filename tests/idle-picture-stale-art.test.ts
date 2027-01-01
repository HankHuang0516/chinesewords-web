// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { PictureQuiz } from '../src/screens/PictureQuiz';
import { Art, lessonArtId } from '../src/art/Art';
import type { Lesson } from '../src/data/types';
import first from '../public/content/bpmf-01.json';
import second from '../public/content/bpmf-02.json';

vi.mock('../src/speech/say', () => ({ say: vi.fn(), preparePromptSpeech: vi.fn().mockResolvedValue(undefined), sayFeedback: vi.fn(), stopSaying: vi.fn() }));
vi.mock('../src/settings/settings', () => ({ currentSettings: () => ({voice:false}), useSettings: () => ({voice:false}) }));
vi.mock('../src/components/YuanyuanFigure', () => ({ YuanyuanFigure: () => null }));
vi.mock('../src/components/CompanionBubble', () => ({ CompanionBubble: () => null, useCompanionLine: () => ({}) }));
vi.mock('../src/components/Stars', () => ({ StarBurst: () => null }));
vi.mock('../src/fx/celebrate', () => ({ celebrate: vi.fn() }));

let root: Root | undefined;
function setup(heldId: string) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  let resolve!: () => void, reject!: () => void;
  const pending = new Promise<void>((ok, no) => { resolve = ok; reject = no; });
  vi.stubGlobal('Image', class {
    src = '';
    decode() { return this.src.endsWith('/art/' + heldId + '.webp') ? pending : Promise.resolve(); }
  });
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById('root')!);
  return { resolve, reject };
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined;
  vi.unstubAllGlobals();
});
const target = () => document.querySelector('[data-testid="picquiz-target"]')!;
const image = () => target().querySelector('img');
const click = async (selector: string) => { await act(async () => (document.querySelector(selector) as HTMLButtonElement).click()); };
async function openNext(lesson: Lesson, currentSymbol: string, currentWord: string, nextWord: string) {
  const old = lessonArtId(lesson.id, currentWord);
  const next = lessonArtId(lesson.id, nextWord);
  const gate = setup(next);
  await act(async () => root!.render(React.createElement(PictureQuiz,{lesson, groupIndex:0, onBack:vi.fn(), onFinish:vi.fn()})));
  expect(image()?.dataset.artId).toBe(old);
  await click('[data-testid="picquiz-option"][data-char="'+currentSymbol+'"]');
  await click('[data-testid="btn-picquiz-next"]');
  expect(target().textContent).toContain(nextWord);
  console.log('new word',nextWord,'visible image',image()?.dataset.artId ?? 'none');
  expect(image()).toBeNull();
  expect(target().textContent).toContain('插圖準備中');
  expect(target().querySelector('[data-art-id]')?.getAttribute('data-art-id')).toBe(next);
  return { ...gate, next };
}
test('圖卡第2題圖片慢載時不把爸爸圖當蘋果，解碼成功才顯示', async () => {
  const gate = await openNext(first as unknown as Lesson,'ㄅ','爸爸','蘋果');
  await act(async () => gate.resolve());
  expect(image()?.dataset.artId).toBe(gate.next);
  expect(image()?.alt).toBe('蘋果');
});
test('圖卡新圖解碼失敗時保留當題占位，絕不退回上一題', async () => {
  const gate = await openNext(second as unknown as Lesson,'ㄧ','衣服','鴨子');
  await act(async () => gate.reject());
  expect(image()).toBeNull();
  expect(target().textContent).toContain('插圖未載入');
  expect(target().querySelector('[data-art-id]')?.getAttribute('data-art-id')).toBe(gate.next);
});
test('一般插圖仍保留已解碼舊圖，維持其他畫面的連續性', async () => {
  const gate = setup('test/stale-art-next');
  await act(async () => root!.render(React.createElement(Art,{id:'test/stale-art-old',alt:'old'})));
  await act(async () => root!.render(React.createElement(Art,{id:'test/stale-art-next',alt:'next'})));
  expect(document.querySelector('img')?.dataset.artId).toBe('test/stale-art-old');
  await act(async () => gate.resolve());
  expect(document.querySelector('img')?.dataset.artId).toBe('test/stale-art-next');
});

// 看板 #1060 Dot 退回：題庫挑戰 QuizBank 單字選錯也要走三段
// 「這個是＋字卡錄音＋重試詞」（sayWrongCard），不能只走一般鼓勵音。
import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QuizBank, clearQuizBankReturn } from '../src/screens/QuizBank';
import type { Lesson } from '../src/data/types';
import { sayFeedback, sayWrongCard } from '../src/speech/say';

vi.mock('../src/speech/say', () => ({ say: vi.fn(), sayFeedback: vi.fn(), sayWrongCard: vi.fn(), stopSaying: vi.fn() }));
vi.mock('../src/art/Art', () => ({ Art: () => null, ScreenBg: () => null }));
vi.mock('../src/components/MascotReaction', () => ({ MascotReaction: () => null }));

const lesson = {
  id: 'k1-01',
  chars: [
    { char: '山', zhuyin: 'ㄕㄢ', say: '山，高山' },
    { char: '水', zhuyin: 'ㄕㄨㄟˇ', say: '水，喝水' },
  ],
  quizBank: [{ id: 'q1', type: '認字選擇', stem: '選出讀ㄕㄨㄟˇ的字', options: ['山', '水'], answer: '水' }],
} as unknown as Lesson;

let dom: JSDOM | undefined;
let root: Root | undefined;

afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.unstubAllGlobals();
  root = undefined;
  dom = undefined;
  clearQuizBankReturn();
});

test('QuizBank 單字選錯走三段 sayWrongCard，不走一般鼓勵音', async () => {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for (const name of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'HTMLElement', 'Element', 'Event', 'MouseEvent']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as unknown as Record<string, unknown>)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(dom.window, 'scrollTo').mockImplementation(() => {});
  clearQuizBankReturn();
  vi.mocked(sayFeedback).mockClear();
  vi.mocked(sayWrongCard).mockClear();
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(QuizBank, { lesson, onBack: vi.fn() })));
  const wrong = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="quiz-bank-choice"]')]
    .find((b) => b.textContent === '山')!;
  act(() => wrong.click());
  expect(vi.mocked(sayWrongCard).mock.calls).toEqual([[{ char: '山', zhuyin: 'ㄕㄢ', say: '山，高山', sayZhuyin: 'ㄕㄢ' }]]);
  expect(vi.mocked(sayFeedback)).not.toHaveBeenCalled();
});

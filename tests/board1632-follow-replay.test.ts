// 看板卡 1632：14 關答對跟讀接播期間按「再聽一次」不可卡住。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const sequences: { parts: unknown[]; onEnd?: () => void }[] = [];
vi.mock('../src/speech/say', () => ({
  stopSaying: vi.fn(),
  sayRecordingSequence: (parts: unknown[], _onUnavailable?: () => void, onEnd?: () => void) => {
    sequences.push({ parts, onEnd });
  },
}));
vi.mock('../src/art/Art', () => ({
  Art: () => null,
  ArtStars: () => null,
}));
vi.mock('../src/components/Hearts', () => ({ Hearts: () => null }));

let dom: JSDOM | undefined;
let root: Root | undefined;

afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined;
  dom?.window.close();
  dom = undefined;
  vi.unstubAllGlobals();
  sequences.length = 0;
});

describe('看板卡 1632 跟讀期間再聽一次不卡住', () => {
  it('答對→跟讀中 replay 停用，接播結束照常進下一題', async () => {
    dom = new JSDOM('<div id="root"></div>', {
      url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true,
    });
    const win = dom.window as unknown as Window & typeof globalThis;
    for (const key of ['document', 'navigator', 'HTMLElement', 'Element', 'Event'] as const) {
      vi.stubGlobal(key, win[key]);
    }
    vi.stubGlobal('window', win);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

    const { ADVANCED_LEVELS } = await import('../src/data/advanced');
    const { AdvancedQuiz } = await import('../src/screens/AdvancedQuiz');
    const level = ADVANCED_LEVELS.find((l) => l.lesson === 14)!;
    const question = level.questions[0];
    root = createRoot(document.getElementById('root')!);
    await act(async () => root!.render(React.createElement(AdvancedQuiz, {
      level, onBack: () => {}, onStart: () => {}, onFinish: () => {},
    })));
    expect(document.querySelector('[data-testid="advanced-progress"]')!.textContent).toContain('第 1 /');

    // 點正確選項（依 label 對 answerId 的選項文字）。
    const answer = question.options.find((o) => o.id === question.answerId)!;
    const optionBtn = [...document.querySelectorAll('[data-testid="advanced-option"]')]
      .find((b) => b.textContent?.includes(answer.label)) as HTMLButtonElement;
    await act(async () => { optionBtn.click(); });

    // 跟讀接播中（最後一段 sequence 帶 onEnd、尚未呼叫）。
    const follow = sequences[sequences.length - 1];
    expect(follow.onEnd).toBeTypeOf('function');
    const replay = document.querySelector('[data-testid="advanced-replay"]') as HTMLButtonElement;
    const before = sequences.length;
    await act(async () => { replay.click(); });
    // replay 不可取消跟讀串：停用且不新增接播。
    expect(replay.disabled).toBe(true);
    expect(sequences).toHaveLength(before);

    // 接播結束 → 進下一題，不卡住。
    await act(async () => { follow.onEnd!(); });
    expect(document.querySelector('[data-testid="advanced-progress"]')!.textContent).toContain('第 2 /');
    const replay2 = document.querySelector('[data-testid="advanced-replay"]') as HTMLButtonElement;
    expect(replay2.disabled).toBe(false);
  });
});

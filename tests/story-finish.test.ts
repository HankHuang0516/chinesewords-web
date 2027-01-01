import { afterEach, describe, expect, it, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { partForProgress, progressWithLead } from '../src/story/pages';

// 看板 #1515：最後一頁等錄音唸完才放煙火／完成／看看獎盃。
let sayDone: (() => void) | undefined;
let sayBlocked: (() => void) | undefined;
let sayCalls = 0;
vi.mock('../src/speech/say', () => ({
  say: (_line: string, onDone?: () => void, _onProgress?: unknown, onBlocked?: () => void) => { sayCalls++; sayDone = onDone; sayBlocked = onBlocked; },
  sayFeedback: vi.fn(),
  stopSaying: vi.fn(),
}));
vi.mock('../src/speech/voice-library', () => ({ preloadNextVoice: () => {} }));
vi.mock('../src/art/Art', () => ({
  Art: () => null,
  storyArtId: () => 'story/test',
}));
vi.mock('../src/components/Stars', () => ({
  StarBurst: () => React.createElement('div', { 'data-testid': 'star-burst' }),
}));
vi.mock('../src/components/MascotReaction', () => ({ MascotReaction: () => null }));
vi.mock('../src/components/CompanionStage', () => ({ CompanionStage: () => null }));
vi.mock('../src/components/GestureGuide', () => ({ GestureGuide: () => null }));
vi.mock('../src/fx/celebration-sound', () => ({ playCelebrationSound: () => {} }));
vi.mock('../src/fx/celebrate', () => ({ celebrate: () => {} }));
vi.mock('../src/share/share-card', () => ({ downloadShareCard: () => '' }));

let root: Root | undefined;
let dom: JSDOM | undefined;

const lesson = {
  id: 'hanlin-g2-b-l03',
  lesson: 3,
  title: '紫斑蝶',
  story: {
    title: '紫斑蝶',
    pages: [{
      text: '紫斑蝶開心地轉圈。',
      ruby: [...'紫斑蝶開心地轉圈。'].map((c) => ({ c })),
    }],
  },
} as never;

async function open(voice: boolean) {
  dom = new JSDOM('<div id="root"></div>', {
    url: 'https://example.test/', pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
  });
  for (const name of ['window', 'document', 'navigator', 'location', 'HTMLElement', 'Element', 'Event', 'MouseEvent', 'MutationObserver']) {
    vi.stubGlobal(name, name === 'window' ? dom.window : (dom.window as never)[name]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('getComputedStyle', dom.window.getComputedStyle.bind(dom.window));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Object.defineProperty(dom.window, 'matchMedia', {
    value: (query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }),
  });
  const { Storybook } = await import('../src/screens/Storybook');
  const { SettingsContext, defaultSettings } = await import('../src/settings/settings');
  const render = async (v: boolean, completedView = false) => {
    await act(async () => root!.render(React.createElement(
      SettingsContext.Provider,
      { value: { ...defaultSettings(), voice: v } },
      React.createElement(Storybook, {
        lesson, guidesSeen: {}, onGuideSeen: () => {}, onBack: () => {},
        onRead: () => {}, completedView, onShowCompletion: () => {}, onHome: () => {},
      }),
    )));
  };
  root = createRoot(document.getElementById('root')!);
  await render(voice);
  return render;
}

const q = (id: string) => document.querySelector(`[data-testid="${id}"]`);

afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  vi.unstubAllGlobals();
  root = undefined; dom = undefined; sayDone = undefined; sayBlocked = undefined; sayCalls = 0;
});

describe('看板 #1515 故事最後一頁等唸完', () => {
  it('唸完前（等 3 秒）沒有煙火、沒有完成、沒有看看獎盃；回地圖照常在', async () => {
    vi.useFakeTimers();
    try {
      await open(true);
      await act(async () => { vi.advanceTimersByTime(3000); });
      expect(q('star-burst')).toBeNull();
      expect(q('story-done')).toBeNull();
      expect(q('btn-course-complete')).toBeNull();
      expect(q('btn-back-map')).toBeTruthy();
    } finally { vi.useRealTimers(); }
  });

  it('唸完後煙火、完成、看看獎盃出現', async () => {
    await open(true);
    expect(q('btn-course-complete')).toBeNull();
    await act(async () => sayDone?.());
    expect(q('star-burst')).toBeTruthy();
    expect(q('story-done')?.textContent).toContain('第 3 課完成！');
    expect(q('btn-course-complete')).toBeTruthy();
  });

  it('唸到一半才關聲音，完成畫面照樣出現', async () => {
    const render = await open(true);
    expect(q('btn-course-complete')).toBeNull();
    await render(false);
    expect(q('story-done')).toBeTruthy();
    expect(q('btn-course-complete')).toBeTruthy();
  });

  it('autoplay 被擋（onBlocked）完成畫面照樣出現，不卡住', async () => {
    await open(true);
    expect(q('btn-course-complete')).toBeNull();
    await act(async () => sayBlocked?.());
    expect(q('story-done')).toBeTruthy();
    expect(q('btn-course-complete')).toBeTruthy();
  });

  it('從獎盃頁回故事書：完成鈕直接在，不重播整頁', async () => {
    const render = await open(true);
    await act(async () => sayDone?.());
    expect(q('btn-course-complete')).toBeTruthy();
    await render(true, true);
    const calls = sayCalls;
    await render(true, false);
    expect(q('btn-course-complete')).toBeTruthy();
    expect(sayCalls).toBe(calls);
  });

  it('換段提早固定 0.3 秒，不是比例（翰林二下第3課第5頁邊界）', () => {
    // 第 5 頁 46 字、第二段從第 28 字「紫斑蝶」起：邊界 27/46。
    // 錄音 9.30 秒唸到邊界；照實際秒數換算，9.00 秒就該換段、8.99 秒還不換。
    const starts = [0, 27 / 46];
    const duration = 9.3 / (27 / 46); // 由 9.30 秒到邊界反推整段秒數，只驗換算
    expect(partForProgress(starts, progressWithLead(9.0 / duration, duration))).toBe(1);
    expect(partForProgress(starts, progressWithLead(8.99 / duration, duration))).toBe(0);
    // 長錄音 60 秒：提早量是 0.3/60=0.5%，不是舊版固定 +1%（等於提早 0.6 秒）
    expect(progressWithLead(0.5, 60)).toBeCloseTo(0.505);
    // 拿不到秒數（TTS）不提早
    expect(progressWithLead(0.5)).toBe(0.5);
    expect(partForProgress([0, 0.5], 0.49)).toBe(0);
    expect(partForProgress([0, 0.5], 0.5)).toBe(1);
  });
});

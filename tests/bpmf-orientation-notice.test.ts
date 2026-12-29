// 手機橫放時每一頁都要蓋「請把手機轉直」（國小認字寫字有、ㄅㄆㄇ 以前沒有，2026-12-26）。
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../src/App';
import { preparePromptSpeech, say, stopSaying } from '../src/speech/say';

vi.mock('../src/data/load', async () => {
  const { default: index } = await import('../public/content/index.json');
  const { default: first } = await import('../public/content/bpmf-01.json');
  const grade = index.grades[0], term = grade.terms[0];
  return {
    loadIndex: async () => ({ ...index, grades: [{ ...grade, terms: [{ ...term, lessons: [term.lessons[0]] }] }] }),
    loadLesson: async () => first,
  };
});
vi.mock('../src/speech/say', () => ({
  say: vi.fn(), preparePromptSpeech: vi.fn().mockResolvedValue(undefined), sayFeedback: vi.fn(), sayRestLine: vi.fn(), stopSaying: vi.fn(), unlockSpeech: vi.fn(),
  sayCompanionLine: vi.fn(), hasTaiwanVoice: () => true,
}));
vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null, ScreenBg: () => null, lessonArtId: () => '' }));
vi.mock('../src/components/ParentFeedback', () => ({ ParentFeedback: () => null }));
vi.mock('../src/components/YuanyuanFigure', () => ({ YuanyuanFigure: () => null, abilityAction: () => 'idle' }));
vi.mock('../src/components/CompanionBubble', () => ({ CompanionBubble: () => null, useCompanionLine: () => ({}), nextCompanionLine: () => ({}) }));
vi.mock('../src/fx/celebrate', () => ({ celebrate: vi.fn() }));
vi.mock('../src/support/events', () => ({ maybeFirstComplete: vi.fn(), paySuccess: vi.fn(), appOpen: vi.fn() }));
vi.mock('../src/progress/foreground-time', () => ({ trackForegroundTime: () => () => {} }));

const NOTICE = '請把手機轉直';
let dom: JSDOM | undefined;
let root: Root | undefined;
let size = [390, 844];
const listeners = new Set<() => void>();
const matches = (query: string) => {
  const [w, h] = size;
  const maxH = /max-height: (\d+)px/.exec(query), maxW = /max-width: (\d+)px/.exec(query);
  return (!query.includes('landscape') || w > h) && (!maxH || h <= Number(maxH[1])) && (!maxW || w <= Number(maxW[1])) && !query.includes('reduced-motion');
};
const turn = async (next: number[]) => { size = next; await act(async () => { listeners.forEach((fn) => fn()); }); };
const find = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

async function open(hash: string, start: number[]) {
  size = start;
  dom = new JSDOM('<div id="root"></div>', { url: `https://example.test/${hash}`, virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  const win = dom.window as any;
  win.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  win.HTMLDialogElement.prototype.close = function () { this.open = false; };
  win.matchMedia = (query: string) => ({
    get matches() { return matches(query); },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  });
  win.scrollTo = () => {};
  for (const key of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'HTMLElement', 'Element', 'Event', 'MouseEvent', 'scrollY', 'scrollTo'])
    vi.stubGlobal(key, key === 'window' ? win : win[key]);
  vi.stubGlobal('requestAnimationFrame', win.requestAnimationFrame.bind(win));
  vi.stubGlobal('cancelAnimationFrame', win.cancelAnimationFrame.bind(win));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.setItem('bpmf-progress', JSON.stringify({
    version: 1, totalSeconds: 0, quizStars: {}, quizMistakes: [], storyRead: {},
    chars: { 'bpmf-01': Object.fromEntries(['ㄅ', 'ㄆ', 'ㄇ'].map((c) => [c, { learnedAt: '2026-01-01T00:00:00Z', writeCount: 1, mistakes: 0 }])) },
  }));
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(React.createElement(App)));
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  dom?.window.close();
  root = undefined; dom = undefined;
  listeners.clear(); vi.mocked(say).mockReset(); vi.mocked(preparePromptSpeech).mockReset().mockResolvedValue(undefined); vi.clearAllMocks(); vi.unstubAllGlobals();
});

const pages = ['#/', '#/settings', '#/about', '#/parent', '#/lesson/bpmf-01', `#/lesson/bpmf-01/char/${encodeURIComponent('ㄅ')}/image`,
  '#/lesson/bpmf-01/quiz/0', '#/lesson/bpmf-01/picquiz/0', '#/lesson/bpmf-01/story'];

describe('手機橫放提示', () => {
  it.each(pages)('844×390 有提示，轉直就消失：%s', async (hash) => {
    await open(hash, [844, 390]);
    expect(find('orientation-notice')?.querySelector('h2')?.textContent).toBe(NOTICE);
    expect((find('orientation-notice') as HTMLDialogElement).open).toBe(true);
    await turn([390, 844]);
    expect(find('orientation-notice')).toBeNull();
    expect(location.hash).toBe(hash);
  });

  it('手機直拿、平板直拿橫放、電腦都不出現', async () => {
    await open('#/', [390, 844]);
    for (const other of [[820, 1180], [1180, 820], [1280, 800], [1024, 768]]) {
      await turn(other);
      expect(find('orientation-notice'), other.join('×')).toBeNull();
    }
  });

  it('答到第 2 題轉橫再轉直，還在第 2 題；轉橫會念提示', async () => {
    await open('#/lesson/bpmf-01/picquiz/0', [390, 844]);
    await act(async () => document.querySelector<HTMLElement>('[data-testid="picquiz-option"]')!.click());
    for (const option of document.querySelectorAll<HTMLElement>('[data-testid="picquiz-option"]')) await act(async () => option.click());
    await act(async () => find('btn-picquiz-next')!.click());
    const before = document.querySelector('.app-shell')!.innerHTML;
    await turn([844, 390]);
    expect(stopSaying).toHaveBeenCalled();
    await act(async () => { await new Promise((done) => setTimeout(done, 120)); });
    expect(say).toHaveBeenLastCalledWith(NOTICE);
    await turn([390, 844]);
    expect(document.querySelector('.app-shell')!.innerHTML).toBe(before);
  });

  it.each(pages)('橫著打開時只念提示，不被課文提示蓋過：%s', async (hash) => {
    await open(hash, [844, 390]);
    await act(async () => { await new Promise((done) => setTimeout(done, 120)); });
    expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE]);
  });

  it('瀏覽器把提示關掉時，還橫著就再打開', async () => {
    await open('#/', [844, 390]);
    const notice = find('orientation-notice') as HTMLDialogElement;
    await act(async () => { notice.open = false; notice.dispatchEvent(new Event('close')); });
    expect(notice.open).toBe(true);
  });

  it('CI 的部署稽核會實際轉橫每一頁（真的瀏覽器）', () => {
    expect(readFileSync(join(process.cwd(), 'scripts/audit-overflow.cjs'), 'utf8')).toContain('await auditRotateAndTitles();');
  });

  it('提示用老師錄音：跟國小認字寫字同一個檔', () => {
    const { files } = JSON.parse(readFileSync(join(process.cwd(), 'public/voice/bpmf/index.json'), 'utf8')) as { files: Record<string, string> };
    expect(files[NOTICE]).toBeTruthy();
    expect(createHash('sha256').update(readFileSync(join(process.cwd(), 'public/voice', files[NOTICE]))).digest('hex'))
      .toBe('c0370fcdfbe653c92b9b426cb405997f0374ca510b2f60b64f49c12e2b840b46');
  });
});

describe('橫放時保留尚未播放的當前題目', () => {
  const cases = [
    ['#/lesson/bpmf-01/quiz/0', '[[audio/bpmf/sym-b.mp3]]爸爸'],
    ['#/lesson/bpmf-01/picquiz/0', '爸爸'],
  ] as const;
  for (const [hash, prompt] of cases) {
    it(`轉直後才補播一次 ${hash}，再次橫直不重播已交棒的題目`, async () => {
      await open(hash, [844, 390]);
      await act(async () => { await new Promise(done => setTimeout(done, 120)); });
      expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE]);
      vi.mocked(say).mockImplementationOnce(line => {
        expect(line).toBe(prompt);
        expect(document.querySelector('dialog.orientation-notice[open]')).toBeNull();
      });
      await turn([390, 844]);
      expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE, prompt]);
      await turn([844, 390]);
      await act(async () => { await new Promise(done => setTimeout(done, 120)); });
      await turn([390, 844]);
      expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE, prompt, NOTICE]);
    });

    it(`轉直前離開題目不得補播舊題 ${hash}`, async () => {
      await open(hash, [844, 390]);
      await act(async () => { await new Promise(done => setTimeout(done, 120)); });
      await act(async () => { history.replaceState(history.state, '', '#/'); window.dispatchEvent(new Event('hashchange')); });
      expect(location.hash).toBe('#/');
      await turn([390, 844]);
      expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE]);
    });

    it(`轉直前語音已關閉不得補播 ${hash}`, async () => {
      await open(hash, [844, 390]);
      await act(async () => { await new Promise(done => setTimeout(done, 120)); });
      await act(async () => {
        localStorage.setItem('bpmf-settings', JSON.stringify({ version: 1, voice: false }));
        window.dispatchEvent(new dom!.window.StorageEvent('storage', { key: 'bpmf-settings' }));
      });
      await turn([390, 844]);
      expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE]);
    });
  }
});


describe('冷載圖卡仍需一次有效的轉直交棒（#1112）', () => {
  function holdPreparation() {
    let finish!: () => void;
    vi.mocked(preparePromptSpeech).mockImplementationOnce(() => new Promise<void>(done => { finish = done; }));
    return () => finish();
  }

  it('詞彙準備未完成時重新轉橫，不消耗待播；再轉直只播一次', async () => {
    const finish = holdPreparation();
    await open('#/lesson/bpmf-01/picquiz/0', [640, 360]);
    await turn([360, 640]);
    expect(vi.mocked(say).mock.calls.map(([line]) => line)).not.toContain('爸爸');
    await turn([640, 360]);
    await act(async () => finish());
    expect(vi.mocked(say).mock.calls.map(([line]) => line)).not.toContain('爸爸');
    await turn([360, 640]);
    expect(vi.mocked(say).mock.calls.filter(([line]) => line === '爸爸')).toHaveLength(1);
    await turn([640, 360]);
    await turn([360, 640]);
    expect(vi.mocked(say).mock.calls.filter(([line]) => line === '爸爸')).toHaveLength(1);
  });

  it('圖卡已作答時取消待播，冷載完成也不蓋過答題回饋', async () => {
    const finish = holdPreparation();
    await open('#/lesson/bpmf-01/picquiz/0', [640, 360]);
    await turn([360, 640]);
    await act(async () => document.querySelector<HTMLElement>('[data-testid="picquiz-option"]:not([data-char="ㄅ"])')!.click());
    await act(async () => finish());
    expect(vi.mocked(say).mock.calls.map(([line]) => line)).not.toContain('爸爸');
  });

  it('手動再聽先接管待播，冷載結束不另外自動重播', async () => {
    const finish = holdPreparation();
    await open('#/lesson/bpmf-01/picquiz/0', [640, 360]);
    await turn([360, 640]);
    await act(async () => find('btn-picquiz-replay')!.click());
    await act(async () => finish());
    expect(vi.mocked(say).mock.calls.filter(([line]) => line === '爸爸')).toHaveLength(1);
  });

  it('詞彙準備未完成離開，完成後不得播舊題', async () => {
    const finish = holdPreparation();
    await open('#/lesson/bpmf-01/picquiz/0', [640, 360]);
    await turn([360, 640]);
    await act(async () => { history.replaceState(history.state, '', '#/'); window.dispatchEvent(new Event('hashchange')); });
    await act(async () => finish());
    expect(vi.mocked(say).mock.calls.map(([line]) => line)).not.toContain('爸爸');
  });
});

describe('圖卡待轉直語音取消生命週期', () => {
  async function voice(enabled: boolean) {
    await act(async () => {
      localStorage.setItem('bpmf-settings', JSON.stringify({version:1, voice:enabled}));
      window.dispatchEvent(new dom!.window.StorageEvent('storage', {key:'bpmf-settings'}));
    });
  }
  async function openPicture() {
    await open('#/lesson/bpmf-01/picquiz/0', [640, 360]);
  }
  function heard() { return vi.mocked(say).mock.calls.filter(([line]) => line === '爸爸').length; }

  it('圖卡橫放等待轉直時，跨頁關語音再開不能補播同題；手動仍可聽', async () => {
    await openPicture();
    await voice(false);
    await voice(true);
    await turn([360, 640]);
    expect(heard()).toBe(0);
    await act(async () => find('btn-picquiz-replay')!.click());
    expect(heard()).toBe(1);
  });

  it('圖卡已轉直但冷錄音未完成，關語音再開不能自動補播', async () => {
    let complete!: () => void;
    vi.mocked(preparePromptSpeech).mockImplementationOnce(() => new Promise<void>(resolve => {complete=resolve;}));
    await openPicture();
    await turn([360, 640]);
    await voice(false);
    await voice(true);
    await act(async () => complete());
    expect(heard()).toBe(0);
    await act(async () => find('btn-picquiz-replay')!.click());
    expect(heard()).toBe(1);
  });

  it('圖卡在語音關閉時開題，待轉直期間開啟語音不自動播同題', async () => {
    await open('#/settings', [640,360]);
    await voice(false);
    await act(async () => { history.replaceState(history.state,'','#/lesson/bpmf-01/picquiz/0'); window.dispatchEvent(new Event('hashchange')); });
    expect(find('btn-picquiz-replay')).not.toBeNull();
    await voice(true);
    await turn([360,640]);
    expect(heard()).toBe(0);
    expect(preparePromptSpeech).not.toHaveBeenCalled();
    await act(async () => find('btn-picquiz-replay')!.click());
    expect(heard()).toBe(1);
  });
});

describe('看板1352：換頁不切斷轉直通知', () => {
  const leave = async () => {
    await act(async () => {
      history.replaceState(history.state, '', '#/');
      window.dispatchEvent(new Event('hashchange'));
    });
    expect(location.hash).toBe('#/');
  };
  for (const dims of [[844,390],[640,360]]) {
    it(`橫放 ${dims.join('×')} 離開小測驗，通知還在播放且不補念舊題`, async () => {
      await open('#/lesson/bpmf-01/quiz/0', dims);
      await act(async () => { await new Promise(done => setTimeout(done, 120)); });
      expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE]);
      vi.mocked(stopSaying).mockClear();
      await leave();
      expect(find('orientation-notice')).not.toBeNull();
      expect(stopSaying).not.toHaveBeenCalled();
      await turn([390,844]);
      expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE]);
    });
  }
  it('已轉直但通知視窗尚未關閉，離頁不切斷通知', async () => {
    await open('#/lesson/bpmf-01/quiz/0', [844,390]);
    await act(async () => { await new Promise(done => setTimeout(done, 120)); });
    // Media query changes before its event closes the existing dialog.
    size = [390,844];
    expect((find('orientation-notice') as HTMLDialogElement).open).toBe(true);
    vi.mocked(stopSaying).mockClear();
    await leave();
    expect(stopSaying).not.toHaveBeenCalled();
    await turn([390,844]);
    expect(vi.mocked(say).mock.calls.map(([line]) => line)).toEqual([NOTICE]);
  });
  it('直放正常離頁仍停止已開始的題目', async () => {
    await open('#/lesson/bpmf-01/quiz/0', [390,844]);
    expect(vi.mocked(say).mock.calls.length).toBeGreaterThan(0);
    vi.mocked(stopSaying).mockClear();
    await leave();
    expect(stopSaying).toHaveBeenCalled();
  });
});

describe('看板1352：換頁與方向事件順序', () => {
  const home = async () => act(async () => {
    history.replaceState(history.state, '', '#/');
    window.dispatchEvent(new Event('hashchange'));
  });
  it('媒體查詢已橫放但視窗未掛載，換頁不搶占即將交棒的全域語音', async () => {
    await open('#/settings',[390,844]);
    size = [844,390];
    expect(find('orientation-notice')).toBeNull();
    vi.mocked(stopSaying).mockClear();
    await home();
    expect(stopSaying).not.toHaveBeenCalled();
    await turn([844,390]);
    expect(find('orientation-notice')).not.toBeNull();
  });
  it('直放從沒有題目 hook 的設定頁返回仍要由導航停止語音', async () => {
    await open('#/settings',[390,844]);
    vi.mocked(stopSaying).mockClear();
    await home();
    expect(stopSaying).toHaveBeenCalledTimes(1);
  });
});

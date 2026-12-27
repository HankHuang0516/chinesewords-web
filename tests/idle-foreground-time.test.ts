import { afterEach, describe, expect, it, vi } from 'vitest';
import { trackForegroundTime } from '../src/progress/foreground-time';

function clock(initiallyVisible = true) {
  let now = 0;
  let visible = initiallyVisible;
  const doc = new Map<string, () => void>();
  const win = new Map<string, () => void>();
  let tick: (() => void) | undefined;
  const saved: number[] = [];
  vi.stubGlobal('document', {
    get visibilityState() { return visible ? 'visible' : 'hidden'; },
    addEventListener: (name: string, fn: () => void) => doc.set(name, fn),
    removeEventListener: (name: string) => doc.delete(name),
  });
  vi.stubGlobal('performance', { now: () => now });
  vi.stubGlobal('window', {
    setInterval: (fn: () => void) => { tick = fn; return 1; },
    clearInterval: () => { tick = undefined; },
    addEventListener: (name: string, fn: () => void) => win.set(name, fn),
    removeEventListener: (name: string) => win.delete(name),
  });
  const stop = trackForegroundTime(n => saved.push(n));
  return {
    saved, stop,
    advance(ms: number) { now += ms; },
    visibility(v: boolean) { visible = v; doc.get('visibilitychange')?.(); },
    page(name: 'pagehide' | 'pageshow') { win.get(name)?.(); },
    tick() { tick?.(); },
    listeners: () => doc.size + win.size + Number(tick !== undefined),
  };
}

describe('幼稚園前景學習時間', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('初始隱藏及背景 timer 不計時，顯示後才算整秒', () => {
    const c = clock(false);
    c.advance(60_000); c.tick();
    c.visibility(true); c.advance(2_400); c.tick();
    expect(c.saved).toEqual([2]);
    c.stop();
  });

  it('連續的 pagehide 不重複入帳，返回時不回填背景時間', () => {
    const c = clock();
    c.advance(2_400); c.page('pagehide'); c.page('pagehide');
    c.advance(40_000); c.page('pageshow');
    c.advance(1_600); c.tick();
    expect(c.saved).toEqual([2, 2]);
    c.stop();
  });

  it('多次短前景累計零頭，背景時間與同一時刻重複事件不計入', () => {
    const c = clock();
    c.advance(600); c.visibility(false); c.visibility(false);
    c.advance(20_000); c.visibility(true); c.advance(650); c.visibility(false);
    c.advance(20_000); c.visibility(true); c.advance(750); c.tick();
    expect(c.saved).toEqual([1, 1]);
    c.stop();
  });

  it('清除計時器與事件監聽，卸載後不再寫入', () => {
    const c = clock();
    expect(c.listeners()).toBe(4);
    c.stop();
    expect(c.listeners()).toBe(0);
    c.advance(20_000); c.tick(); c.visibility(false); c.page('pagehide');
    expect(c.saved).toEqual([]);
  });
  it('pagehide 已發出但 visibilityState 仍 visible：後續 tick 不得重啟或計入背景', () => {
    const c = clock();
    c.advance(2400); c.page('pagehide');
    c.advance(10_000); c.tick();
    c.advance(10_000); c.tick();
    expect(c.saved).toEqual([2]);
    c.page('pageshow');
    c.advance(1600); c.tick();
    expect(c.saved).toEqual([2, 2]);
    c.stop();
  });

  it('pagehide 至 pageshow 之間的可見事件不恢復計時，pageshow 隱藏亦不恢復', () => {
    const c = clock();
    c.advance(500); c.page('pagehide');
    c.visibility(false); c.advance(3000); c.visibility(true);
    c.advance(10_000); c.tick();
    expect(c.saved).toEqual([]);
    c.visibility(false); c.page('pageshow');
    c.advance(20_000); c.tick();
    expect(c.saved).toEqual([]);
    c.visibility(true); c.advance(1500); c.tick();
    expect(c.saved).toEqual([2]);
    c.stop();
  });

});

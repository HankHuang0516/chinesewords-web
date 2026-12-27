import { afterEach, describe, expect, it, vi } from 'vitest';
import { trackForegroundTime } from '../src/progress/foreground-time';

// 看板 #124 / qa-playbook #34：回到前景 <1 秒不多記 10 秒。
describe('前景學習計時（看板 #124）', () => {
  afterEach(() => vi.unstubAllGlobals());

  function setup() {
    let now = 0;
    let visible = true;
    let tick: (() => void) | null = null;
    const docListeners = new Map<string, () => void>();
    const winListeners = new Map<string, () => void>();
    vi.stubGlobal('performance', { now: () => now });
    vi.stubGlobal('document', {
      get visibilityState() { return visible ? 'visible' : 'hidden'; },
      addEventListener: (name: string, fn: () => void) => docListeners.set(name, fn),
      removeEventListener: (name: string) => docListeners.delete(name),
    });
    vi.stubGlobal('window', {
      setInterval: (fn: () => void) => { tick = fn; return 1; },
      clearInterval: () => { tick = null; },
      addEventListener: (name: string, fn: () => void) => winListeners.set(name, fn),
      removeEventListener: (name: string) => winListeners.delete(name),
    });
    const saved: number[] = [];
    const stop = trackForegroundTime((seconds) => saved.push(seconds));
    return {
      saved,
      stop,
      advance(ms: number) { now += ms; },
      setVisible(value: boolean) {
        visible = value;
        docListeners.get('visibilitychange')?.();
      },
      page(name: "pagehide" | "pageshow") { winListeners.get(name)?.(); },
      tick() { tick?.(); },
      total: () => saved.reduce((a, b) => a + b, 0),
    };
  }

  it('背景 9.5 秒、回前景 0.75 秒：不多記 10 秒', () => {
    const clock = setup();
    clock.setVisible(false);
    clock.advance(9_500);
    clock.setVisible(true);
    clock.advance(750);
    clock.tick();
    expect(clock.total()).toBeLessThanOrEqual(1);
    clock.stop();
  });

  it('整段背景不記；連續前景 10.2 秒記 10 秒', () => {
    const clock = setup();
    clock.setVisible(false);
    clock.advance(10_200);
    clock.tick();
    expect(clock.total()).toBe(0);
    clock.setVisible(true);
    clock.advance(10_200);
    clock.tick();
    expect(clock.total()).toBe(10);
    clock.stop();
  });

  it('前景零頭跨背景累計，不遺失也不倒算背景', () => {
    const clock = setup();
    clock.advance(600);
    clock.setVisible(false);
    clock.advance(60_000);
    clock.setVisible(true);
    clock.advance(600);
    clock.setVisible(false);
    expect(clock.total()).toBe(1);
    clock.stop();
  });
  it('pagehide 已發出但 visibilityState 仍 visible：後續 tick 不得重啟或計入背景', () => {
    const c = setup();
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
    const c = setup();
    c.advance(500); c.page('pagehide');
    c.setVisible(false); c.advance(3000); c.setVisible(true);
    c.advance(10_000); c.tick();
    expect(c.saved).toEqual([]);
    c.setVisible(false); c.page('pageshow');
    c.advance(20_000); c.tick();
    expect(c.saved).toEqual([]);
    c.setVisible(true); c.advance(1500); c.tick();
    expect(c.saved).toEqual([2]);
    c.stop();
  });

});

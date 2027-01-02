// 看板卡 1632：問法→目標、調名→跟讀須依序接播，不互相取消。
import { afterEach, describe, expect, it, vi } from 'vitest';

class FakeAudio {
  static instances: FakeAudio[] = [];
  static played: string[] = [];
  src = '';
  playbackRate = 1;
  volume = 1;
  preservesPitch = true;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  currentTime = 0;
  constructor() { FakeAudio.instances.push(this); }
  play(): Promise<void> { FakeAudio.played.push(this.src); return Promise.resolve(); }
  pause(): void {}
}

const flush = async () => new Promise<void>((r) => setTimeout(r, 20));

describe('看板卡 1632 語音依序接播', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it('前段播完才播下一段，缺檔回報後仍接下一段', async () => {
    vi.stubGlobal('window', { speechSynthesis: { getVoices: () => [], cancel: () => {}, onvoiceschanged: null } });
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('fetch', async () => ({
      ok: true, status: 200,
      json: async () => ({ version: '1', files: {
        '聽一聽，是哪一個？': 'bpmf/prompt.mp3', '媽': 'bpmf/ma.mp3',
      } }),
    }));
    FakeAudio.instances = []; FakeAudio.played = [];
    const say = await import('../src/speech/say');
    const unavailable = vi.fn(); const ended = vi.fn();
    say.sayRecordingSequence([
      { kind: 'recording', text: '聽一聽，是哪一個？' },
      { kind: 'recording', text: '缺檔' },
      { kind: 'recording', text: '媽' },
    ], unavailable, ended);
    await flush();
    // 只播第一段，尚未取消／跳到目標。
    expect(FakeAudio.played).toHaveLength(1);
    expect(FakeAudio.played[0]).toContain('prompt.mp3');
    expect(ended).not.toHaveBeenCalled();
    FakeAudio.instances[0].onended?.();
    await flush();
    // 缺檔回報不可用，接著播媽。
    expect(unavailable).toHaveBeenCalledTimes(1);
    expect(FakeAudio.played).toHaveLength(2);
    expect(FakeAudio.played[1]).toContain('ma.mp3');
    FakeAudio.instances[0].onended?.();
    await flush();
    expect(ended).toHaveBeenCalledTimes(1);
  });
});

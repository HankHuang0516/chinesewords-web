// 看板 #1060：選錯只念「這個是」就停。
// 根因：拼句（及拼詞／小測驗）選到非本課字時 charSay 退為單字，
// 該單字多半沒有錄音，舊流程退裝置 TTS，onend 不觸發／無聲時
// 序列卡住，後段重試詞不播。
// Mac 定案：字卡有錄音才念三段「這個是＋字卡錄音＋重試詞」；
// 沒有錄音就不念「這個是」，直接念重試詞，不用裝置 TTS 冒充。
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const catalogs: Record<string, Record<string, string>> = {
  common: {
    '這個是': 'common/common-wrong-this-is.mp3',
    '再試試看': 'common/common-wrong-retry-1.mp3',
    '沒關係，再試一次': 'common/common-wrong-retry-2.mp3',
    '加油，再想一想': 'common/common-wrong-retry-3.mp3',
  },
  'k1-01': { '你，你好的你': 'k1-01/k1-l01-char-01.mp3' },
};

const played: string[] = [];

class FakeAudio {
  src = '';
  volume = 1;
  playbackRate = 1;
  preservesPitch = false;
  duration = 1;
  currentTime = 0;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeupdate: (() => void) | null = null;
  play(): Promise<void> {
    played.push(this.src);
    queueMicrotask(() => this.onended?.());
    return Promise.resolve();
  }
  pause(): void {}
}

async function waitForPlayed(count: number): Promise<void> {
  for (let i = 0; i < 100 && played.length < count; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  // 再等一段，確認沒有多播（例如缺錄音時誤播「這個是」）。
  await new Promise((resolve) => setTimeout(resolve, 400));
}

beforeEach(() => {
  vi.resetModules();
  played.length = 0;
  vi.stubEnv('VITE_CW_SHARED_MEDIA', '0');
  vi.stubGlobal('window', {});
  vi.stubGlobal('location', { hostname: 'localhost', search: '', hash: '#/lesson/k1-01' });
  vi.stubGlobal('Audio', FakeAudio);
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const scope = /voice\/([^/]+)\/index\.json/.exec(url)?.[1] ?? 'common';
    return new Response(JSON.stringify({ version: 'v', files: catalogs[scope] ?? {}, warm: [] }));
  }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('看板 #1060 選錯語音（Mac 定案）', () => {
  it('有字卡錄音：三段依序播完（這個是＋字卡錄音＋重試詞）', async () => {
    const { sayWrongCard } = await import('../src/speech/say');
    sayWrongCard('你，你好的你');
    await waitForPlayed(3);
    expect(played).toEqual([
      expect.stringContaining('common-wrong-this-is.mp3'),
      expect.stringContaining('k1-l01-char-01.mp3'),
      expect.stringContaining('common-wrong-retry-1.mp3'),
    ]);
  });

  it('沒有單字錄音：不念「這個是」，直接念重試詞', async () => {
    const { sayWrongCard } = await import('../src/speech/say');
    sayWrongCard('的');
    await waitForPlayed(1);
    expect(played).toEqual([expect.stringContaining('common-wrong-retry-1.mp3')]);
  });

  it('wrongCardParts 兩種情況的段落組成', async () => {
    const { wrongCardParts } = await import('../src/speech/say');
    expect(wrongCardParts('你，你好的你', '再試試看', true).map((p) => p.value))
      .toEqual(['這個是', '', '你，你好的你', '', '再試試看']);
    expect(wrongCardParts('的', '再試試看', false).map((p) => p.value))
      .toEqual(['再試試看']);
    // 三段皆 noFallback：缺錄音不退裝置 TTS。
    expect(wrongCardParts('你，你好的你', '再試試看', true)
      .filter((p) => p.kind === 'text').every((p) => p.noFallback)).toBe(true);
    expect(wrongCardParts('的', '再試試看', false).every((p) => p.noFallback)).toBe(true);
  });

  it('utter watchdog 秒數照字數算，長句不被 3.5 秒截斷（Mac 21:33）', async () => {
    const { utterWatchdogMs } = await import('../src/speech/say');
    // 短句維持 3.5 秒下限；長句照字數拉長（rate 0.8、每字 700ms）。
    expect(utterWatchdogMs('再試試看', 0.8)).toBe(3500);
    expect(utterWatchdogMs('小朋友我們一起慢慢念把字卡放回格子裡面去', 0.8)).toBe(17500);
    expect(utterWatchdogMs('小朋友我們一起慢慢念把字卡放回格子裡面去', 0.65)).toBeGreaterThan(17500);
    const src = readFileSync('src/speech/say.ts', 'utf8');
    expect(src).toContain('setTimeout(done, utterWatchdogMs(clean, u.rate))');
    expect(src).not.toContain('setTimeout(done, 3500)');
  });

  it('長句走裝置 TTS：3.5 秒未念完不觸發 onDone，watchdog 到才往下', async () => {
    const spoken: string[] = [];
    class FakeUtterance {
      lang = ''; rate = 1; volume = 1; voice: unknown = null;
      onend: (() => void) | null = null; onerror: (() => void) | null = null;
      onboundary: ((e: { charIndex: number }) => void) | null = null;
      constructor(public text: string) {}
    }
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    vi.stubGlobal('window', {
      speechSynthesis: {
        getVoices: () => [{ lang: 'zh-TW', name: 'Mei-Jia' }],
        // onend 永不觸發，模擬裝置 TTS 卡住。
        speak: (u: FakeUtterance) => { spoken.push(u.text); },
        cancel: () => {},
      },
    });
    const { say } = await import('../src/speech/say');
    vi.useFakeTimers();
    try {
      const onDone = vi.fn();
      say('小朋友我們一起慢慢念把字卡放回格子裡面去', onDone);
      // 讓 findRecording 的 fetch promise 先 resolve、進到 utter。
      await vi.advanceTimersByTimeAsync(0);
      expect(spoken).toEqual(['小朋友我們一起慢慢念把字卡放回格子裡面去']);
      await vi.advanceTimersByTimeAsync(3500);
      expect(onDone).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(14000);
      expect(onDone).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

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
    // Mac 04:10 多音字：單字錄音以「字（注音）」為索引 key，讀音不同是不同錄音。
    '長（ㄔㄤˊ）': 'common/common-char-chang2.mp3',
    '長（ㄓㄤˇ）': 'common/common-char-zhang3.mp3',
    '樂（ㄌㄜˋ）': 'common/common-char-le4.mp3',
    '樂': 'common/common-char-le-bare.mp3',
    '（ㄉㄥ）': 'common/common-card-deng1.mp3',
  },
  'k1-01': { '你，你好的你': 'k1-01/k1-l01-char-01.mp3', '我，我們的我': 'k1-01/k1-l01-char-02.mp3' },
};

const played: string[] = [];
let stallSrc = '';
let longSrc = '';
const audioInstances: FakeAudio[] = [];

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
  constructor() { audioInstances.push(this); }
  play(): Promise<void> {
    played.push(this.src);
    if (stallSrc && this.src.includes(stallSrc)) return Promise.resolve(); // play 後無 ended/error，媒體卡住
    if (longSrc && this.src.includes(longSrc)) {
      this.duration = 30;
      const timer = setInterval(() => { this.currentTime += 0.5; this.ontimeupdate?.(); }, 500);
      const ended = this.onended;
      this.onended = () => { clearInterval(timer); ended?.(); };
      return Promise.resolve();
    }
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
  stallSrc = '';
  longSrc = '';
  audioInstances.length = 0;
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

  it('多音字照畫面注音找錄音：同字兩讀音各播對（Mac 04:10）', async () => {
    const { sayWrongCard } = await import('../src/speech/say');
    sayWrongCard({ char: '長', zhuyin: 'ㄔㄤˊ' });
    await waitForPlayed(3);
    expect(played).toEqual([
      expect.stringContaining('common-wrong-this-is.mp3'),
      expect.stringContaining('common-char-chang2.mp3'),
      expect.stringContaining('common-wrong-retry-1.mp3'),
    ]);
    played.length = 0;
    sayWrongCard({ char: '長', zhuyin: 'ㄓㄤˇ' });
    await waitForPlayed(3);
    expect(played[1]).toContain('common-char-zhang3.mp3');
    expect(played).toHaveLength(3);
  });

  it('多音字只有一種讀音有錄音：另一讀音當缺錄音只念重試詞，不退回只看字', async () => {
    const { sayWrongCard } = await import('../src/speech/say');
    // 索引有「樂（ㄌㄜˋ）」與裸字「樂」，但畫面是ㄩㄝˋ：兩者都不可播。
    sayWrongCard({ char: '樂', zhuyin: 'ㄩㄝˋ', say: '樂，音樂的樂', sayZhuyin: 'ㄩㄝˋ' });
    await waitForPlayed(1);
    expect(played).toEqual([expect.stringContaining('common-wrong-retry-1.mp3')]);
  });

  it('本課字卡 say 讀音與畫面注音不同：不播 say，改找同讀音錄音', async () => {
    const { sayWrongCard } = await import('../src/speech/say');
    sayWrongCard({ char: '樂', zhuyin: 'ㄌㄜˋ', say: '樂，音樂的樂', sayZhuyin: 'ㄩㄝˋ' });
    await waitForPlayed(3);
    expect(played[1]).toContain('common-char-le4.mp3');
    expect(played).toHaveLength(3);
  });

  it('同音字共用一支：燈、登都播ㄉㄥ；本課有自己的字卡錄音時先播自己的', async () => {
    const { sayWrongCard } = await import('../src/speech/say');
    for (const char of ['燈', '登']) {
      played.length = 0;
      sayWrongCard({ char, zhuyin: 'ㄉㄥ' });
      await waitForPlayed(3);
      expect(played[1], char).toContain('common-card-deng1.mp3');
    }
    played.length = 0;
    sayWrongCard({ char: '等', zhuyin: 'ㄉㄥˇ' });
    await waitForPlayed(1);
    expect(played, '聲調不同就不能借，只念重試詞').toEqual([expect.stringMatching(/common-wrong-retry-\d\.mp3/)]);
    played.length = 0;
    sayWrongCard({ char: '樂', zhuyin: 'ㄌㄜˋ' });
    await waitForPlayed(3);
    expect(played[1]).toContain('common-char-le4.mp3');
  });

  it('wrongCardRecordingTexts 候選只含同讀音 key，畫面無注音不查錄音', async () => {
    const { wrongCardRecordingTexts } = await import('../src/speech/say');
    expect(wrongCardRecordingTexts({ char: '長', zhuyin: 'ㄔㄤˊ', say: '長，長大的長', sayZhuyin: 'ㄓㄤˇ' }))
      .toEqual(['長（ㄔㄤˊ）', '（ㄔㄤˊ）']);
    expect(wrongCardRecordingTexts({ char: '長', zhuyin: 'ㄓㄤˇ', say: '長，長大的長', sayZhuyin: 'ㄓㄤˇ' }))
      .toEqual(['長（ㄓㄤˇ）', '長，長大的長', '（ㄓㄤˇ）']);
    expect(wrongCardRecordingTexts({ char: '長', zhuyin: null, say: '長，長大的長', sayZhuyin: 'ㄓㄤˇ' }))
      .toEqual([]);
  });

  it('索引載不到（production 404）：三段真退裝置 TTS，不靜默（muse-15 退回）', async () => {
    // 正式站 shared-media 開啟時索引 404 會 throw；舊版 playParts 把
    // findRecording 的 reject 走 mediaFailure 直接跳段，三段全靜默。
    vi.stubEnv('VITE_CW_SHARED_MEDIA', 'production');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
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
        speak: (u: FakeUtterance) => { spoken.push(u.text); queueMicrotask(() => u.onend?.()); },
        cancel: () => {},
      },
    });
    const { sayWrongCard } = await import('../src/speech/say');
    sayWrongCard('你，你好的你');
    for (let i = 0; i < 60 && spoken.length < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    expect(spoken).toEqual(['這個是', '你 你好的你', '再試試看']);
    expect(played).toEqual([]);
  });

  it('wrongCardParts 三種情況的段落組成', async () => {
    const { wrongCardParts } = await import('../src/speech/say');
    expect(wrongCardParts('你，你好的你', '再試試看', 'found').map((p) => p.value))
      .toEqual(['這個是', '', '你，你好的你', '', '再試試看']);
    expect(wrongCardParts('的', '再試試看', 'missing').map((p) => p.value))
      .toEqual(['再試試看']);
    // 有錄音／確定缺錄音皆 noFallback：不退裝置 TTS 冒充。
    expect(wrongCardParts('你，你好的你', '再試試看', 'found')
      .filter((p) => p.kind === 'text').every((p) => p.noFallback)).toBe(true);
    expect(wrongCardParts('的', '再試試看', 'missing').every((p) => p.noFallback)).toBe(true);
    // 索引載不到（不知道）：照舊三段可退裝置 TTS 鼓勵，不靜默。
    const unavailable = wrongCardParts('手，拍手的手', '再試試看', 'unavailable');
    expect(unavailable.map((p) => p.value))
      .toEqual(['這個是', '', '手，拍手的手', '', '再試試看']);
    expect(unavailable.filter((p) => p.kind === 'text').every((p) => !p.noFallback)).toBe(true);
    // unavailable 段落直接走 TTS（ttsOnly），不經 findRecording reject 跳段。
    expect(unavailable.filter((p) => p.kind === 'text').every((p) => p.ttsOnly)).toBe(true);
    expect(wrongCardParts('你，你好的你', '再試試看', 'found')
      .filter((p) => p.kind === 'text').every((p) => !p.ttsOnly)).toBe(true);
  });

  it('recordingLookup 分 found／missing／unavailable', async () => {
    const { recordingLookup } = await import('../src/speech/voice-library');
    expect(await recordingLookup('你，你好的你')).toBe('found');
    expect(await recordingLookup('的')).toBe('missing');
    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
    const fresh = await import('../src/speech/voice-library');
    expect(await fresh.recordingLookup('手，拍手的手')).toBe('unavailable');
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

  it('中段 MP3 play 後無 ended/error 停滯：限時恢復往下播重試詞（Dot 退回）', async () => {
    stallSrc = 'k1-l01-char-01.mp3';
    const { sayWrongCard } = await import('../src/speech/say');
    vi.useFakeTimers();
    try {
      sayWrongCard('你，你好的你');
      await vi.advanceTimersByTimeAsync(1000);
      expect(played).toEqual([
        expect.stringContaining('common-wrong-this-is.mp3'),
        expect.stringContaining('k1-l01-char-01.mp3'),
      ]);
      // 中段卡住不前進：限時（4 秒無進度）後必須往下播重試詞，不等 30 秒。
      await vi.advanceTimersByTimeAsync(6000);
      expect(played).toEqual([
        expect.stringContaining('common-wrong-this-is.mp3'),
        expect.stringContaining('k1-l01-char-01.mp3'),
        expect.stringContaining('common-wrong-retry-1.mp3'),
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('連續選錯競態：先查的先回來，第二次錯答不被丟棄（Dot 複審）', async () => {
    // 索引查詢未完成時連點錯「你」再「我」，查詢完成後只能播第二次。
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      await gate;
      const scope = /voice\/([^/]+)\/index\.json/.exec(url)?.[1] ?? 'common';
      return new Response(JSON.stringify({ version: 'v', files: catalogs[scope] ?? {}, warm: [] }));
    }));
    const { sayWrongCard } = await import('../src/speech/say');
    sayWrongCard('你，你好的你');
    sayWrongCard('我，我們的我');
    release();
    await waitForPlayed(3);
    expect(played).toEqual([
      expect.stringContaining('common-wrong-this-is.mp3'),
      expect.stringContaining('k1-l01-char-02.mp3'),
      expect.stringContaining('common-wrong-retry-2.mp3'),
    ]);
  });

  it('連續選錯競態：後查的先回來，先查的遲到不蓋掉第二次（Dot 複審）', async () => {
    const { sayWrongCard } = await import('../src/speech/say');
    // 第一次兩候選皆缺（查兩輪較慢），第二次一候選找到（先回來）。
    sayWrongCard({ char: '樂', zhuyin: 'ㄩㄝˋ', say: '樂，音樂的樂', sayZhuyin: 'ㄩㄝˋ' });
    sayWrongCard('你，你好的你');
    await waitForPlayed(3);
    expect(played).toEqual([
      expect.stringContaining('common-wrong-this-is.mp3'),
      expect.stringContaining('k1-l01-char-01.mp3'),
      expect.stringContaining('common-wrong-retry-2.mp3'),
    ]);
  });

  it('選錯查詢期間選對／離開 stopSaying：舊查詢回來不出聲（Dot 複審負控）', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      await gate;
      const scope = /voice\/([^/]+)\/index\.json/.exec(url)?.[1] ?? 'common';
      return new Response(JSON.stringify({ version: 'v', files: catalogs[scope] ?? {}, warm: [] }));
    }));
    const { sayWrongCard, stopSaying } = await import('../src/speech/say');
    sayWrongCard('你，你好的你');
    stopSaying();
    release();
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(played).toEqual([]);
  });

  it('正常長音檔持續前進不被停滯 watchdog 截斷，再拿卡取消舊語音', async () => {
    longSrc = 'k1-l01-char-01.mp3';
    const { sayWrongCard, stopSaying } = await import('../src/speech/say');
    vi.useFakeTimers();
    try {
      sayWrongCard('你，你好的你');
      await vi.advanceTimersByTimeAsync(10000);
      // 30 秒長音檔 currentTime 持續前進，10 秒後仍在中段、重試詞未播。
      expect(played).toHaveLength(2);
      expect(audioInstances[0].currentTime).toBeGreaterThan(5);
      // 再拿卡取消：舊序列不再往下播重試詞。
      stopSaying();
      audioInstances[0].onended?.();
      await vi.advanceTimersByTimeAsync(6000);
      expect(played).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

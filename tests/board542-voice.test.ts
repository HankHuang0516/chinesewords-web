// 看板 #542（qa-playbook #108）：固定例詞錄音取不到時，裝置只有粵語聲線不得選 zh-HK 朗讀國語例詞。
// 假瀏覽器語音環境＋假 fetch，只測 src/speech/say.ts 的選聲線與退回邏輯。
// 正式站層（合併換版後）由核對 muse-17 做完整 E2E。
import { afterEach, describe, expect, it, vi } from 'vitest';

// FakeVoice 具備 SpeechSynthesisVoice 全部 5 個欄位，才能直接傳給 isTaiwanMandarinVoice（tsc strict）。
type FakeVoice = { lang: string; name: string; voiceURI: string; default: boolean; localService: boolean };

const ZH_HK: FakeVoice = { lang: 'zh-HK', name: 'Google 粵語（香港）', voiceURI: 'Google 粵語（香港）', default: false, localService: true };
const ZH_TW: FakeVoice = { lang: 'zh-TW', name: 'Google 國語（臺灣）', voiceURI: 'Google 國語（臺灣）', default: false, localService: true };
const ZH_CN: FakeVoice = { lang: 'zh-CN', name: 'Google 普通話（中國）', voiceURI: 'Google 普通話（中國）', default: false, localService: true };
const CMN_HANT_TW: FakeVoice = { lang: 'cmn-Hant-TW', name: 'Microsoft HsiaoChen Online', voiceURI: 'Microsoft HsiaoChen Online', default: false, localService: false };
const HSIAOCHEN_US: FakeVoice = { lang: 'en-US', name: 'Microsoft HsiaoChen Online', voiceURI: 'Microsoft HsiaoChen Online', default: false, localService: false };
const YUE_HK: FakeVoice = { lang: 'yue-Hant-HK', name: 'Google 粵語（香港）', voiceURI: 'Google 粵語（香港）', default: false, localService: true };
const YUNYANG_CN: FakeVoice = { lang: 'cmn-Hans-CN', name: 'Microsoft Yunyang Online', voiceURI: 'Microsoft Yunyang Online', default: false, localService: false };

class FakeUtterance {
  text: string;
  lang = '';
  rate = 1;
  voice: FakeVoice | null = null;
  volume = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

class FakeAudio {
  static instances: FakeAudio[] = [];
  src = '';
  playbackRate = 1;
  volume = 1;
  preservesPitch = true;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  currentTime = 0;
  constructor() {
    FakeAudio.instances.push(this);
  }
  play(): Promise<void> {
    return Promise.resolve();
  }
  pause(): void {}
}

interface FakeSynth {
  getVoices: () => FakeVoice[];
  speak: (u: FakeUtterance) => void;
  cancel: () => void;
  resume: () => void;
  onvoiceschanged: (() => void) | null;
}

function makeSynth(voices: FakeVoice[]): { synth: FakeSynth; spoken: FakeUtterance[] } {
  const spoken: FakeUtterance[] = [];
  const synth: FakeSynth = {
    getVoices: () => voices,
    speak: (u) => {
      spoken.push(u);
      queueMicrotask(() => u.onend?.());
    },
    cancel: () => {},
    resume: () => {},
    onvoiceschanged: null,
  };
  return { synth, spoken };
}

/** 錄音索引取不到（修前重現條件：voice/bpmf/index.json 回 503）。 */
const fetch503 = async () => ({ ok: false, status: 503, json: async () => ({}) });
/** 固定錄音正常：索引有「爸爸」。 */
const fetchIndex = async () => ({
  ok: true,
  status: 200,
  json: async () => ({ version: '1', files: { '爸爸': 'bpmf/爸爸.mp3' } }),
});

async function setup(voices: FakeVoice[], fetchImpl: (url: string) => Promise<unknown>) {
  const { synth, spoken } = makeSynth(voices);
  vi.stubGlobal('window', { speechSynthesis: synth });
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  vi.stubGlobal('Audio', FakeAudio);
  vi.stubGlobal('fetch', fetchImpl as unknown as typeof fetch);
  FakeAudio.instances = [];
  vi.resetModules();
  const say = await import('../src/speech/say');
  return { say, spoken };
}

const flush = async (ms = 50) => new Promise<void>((r) => setTimeout(r, ms));

describe('看板 #542 選聲線（qa-playbook #108）', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('複驗1：zh-HK only 時不念粵語（靜默；修前會選到 zh-HK）', async () => {
    const { say, spoken } = await setup([ZH_HK], fetch503);
    say.say('爸爸');
    await flush();
    expect(spoken).toHaveLength(0);
    expect(say.hasTaiwanVoice()).toBe(false);
  });

  it('複驗2：有 zh-TW 時正常選台灣國語聲線', async () => {
    const { say, spoken } = await setup([ZH_HK, ZH_TW], fetch503);
    say.say('爸爸');
    await flush();
    expect(spoken).toHaveLength(1);
    expect(spoken[0].voice?.lang).toBe('zh-TW');
    expect(spoken[0].lang).toBe('zh-TW');
    expect(say.hasTaiwanVoice()).toBe(true);
  });

  it('複驗3：固定錄音正常時照播錄音，不走 TTS', async () => {
    const { say, spoken } = await setup([ZH_HK], fetchIndex);
    say.say('爸爸');
    await flush();
    expect(FakeAudio.instances).toHaveLength(1);
    expect(FakeAudio.instances[0].src).toContain('voice/bpmf/爸爸.mp3');
    expect(spoken).toHaveLength(0);
  });

  it('isTaiwanMandarinVoice 接受清單：zh-TW／cmn-Hant-TW／台灣名稱接受，zh-HK／yue／zh-CN 不接受', async () => {
    const { say } = await setup([], fetch503);
    expect(say.isTaiwanMandarinVoice(ZH_TW)).toBe(true);
    expect(say.isTaiwanMandarinVoice(CMN_HANT_TW)).toBe(true);
    expect(say.isTaiwanMandarinVoice(HSIAOCHEN_US)).toBe(true);
    expect(say.isTaiwanMandarinVoice(ZH_HK)).toBe(false);
    expect(say.isTaiwanMandarinVoice(YUE_HK)).toBe(false);
    expect(say.isTaiwanMandarinVoice(ZH_CN)).toBe(false);
    expect(say.isTaiwanMandarinVoice(YUNYANG_CN)).toBe(false);
  });
});

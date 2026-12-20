import { afterEach, expect, test, vi } from 'vitest';
import { defaultSettings, setCurrentSettings, SPEED_RATE } from '../src/settings/settings';
import { say, stopSaying } from '../src/speech/say';

class Utterance {
  lang = '';
  rate = 1;
  constructor(readonly text: string) {}
}

function fakeSpeech() {
  const events: string[] = [];
  const speak = vi.fn((utterance: Utterance) => events.push(utterance.text));
  const cancel = vi.fn(() => events.push('cancel'));
  vi.stubGlobal('window', { speechSynthesis: { cancel, speak, getVoices: () => [{ lang: 'zh-TW', name: 'Mei-Jia' }] } });
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  return { cancel, speak, events };
}

afterEach(() => {
  vi.unstubAllGlobals();
  setCurrentSettings(defaultSettings());
});

test('新題目先停上一句，朗讀使用設定速度；離開時可停止', async () => {
  const { events, speak } = fakeSpeech();
  setCurrentSettings({ ...defaultSettings(), speed: 'slow' });
  say('第一題。');
  await vi.waitFor(() => expect(events).toEqual(['cancel', '第一題']));
  say('第二題。');
  await vi.waitFor(() => expect(events).toEqual(['cancel', '第一題', 'cancel', '第二題']));
  stopSaying();
  expect(events).toEqual(['cancel', '第一題', 'cancel', '第二題', 'cancel']);
  expect(speak.mock.calls.map(([u]) => u.rate)).toEqual([SPEED_RATE.slow, SPEED_RATE.slow]);
});

test('關閉語音時不送出朗讀，也不把只有標點的題目排進佇列', async () => {
  const { speak } = fakeSpeech();
  setCurrentSettings({ ...defaultSettings(), voice: false });
  say('這題不念');
  expect(speak).not.toHaveBeenCalled();
  setCurrentSettings(defaultSettings());
  say('。？！');
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(speak).not.toHaveBeenCalled();
});

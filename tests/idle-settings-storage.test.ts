import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentSettings, defaultSettings, loadSettings, saveSettings, setCurrentSettings } from '../src/settings/settings';
import { emptyProgress, saveProgress } from '../src/progress/progress';

function storage(seed: Record<string, string> = {}) {
  const values = new Map(Object.entries(seed));
  const getItem = vi.fn((key: string) => values.get(key) ?? null);
  const setItem = vi.fn((key: string, value: string) => { values.set(key, value); });
  vi.stubGlobal('localStorage', { getItem, setItem });
  return { values, getItem, setItem };
}

describe('幼稚園設定存檔與容錯', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    setCurrentSettings(defaultSettings());
  });

  it('六項偏好完整保存，同時不覆寫獨立的學習進度', () => {
    const s = storage();
    const progress = { ...emptyProgress(), quizStars: { 'bpmf-01': [3, 2] } };
    saveProgress(progress);
    const wanted = { ...defaultSettings(), zhuyin: false, voice: false, speed: 'slow', hand: 'left', strokeSpeed: 'fast' } as const;
    saveSettings(wanted);
    expect(loadSettings()).toEqual(wanted);
    expect(JSON.parse(s.values.get('bpmf-progress')!)).toEqual(progress);
    expect(JSON.parse(s.values.get('bpmf-settings')!)).toEqual(wanted);
  });

  it('舊版或壞欄位以預設補齊，但保留有效的個別偏好', () => {
    storage({ 'bpmf-settings': JSON.stringify({ version: 1, zhuyin: false, voice: 'false', speed: 'bad', hand: 'left', strokeSpeed: 'slow' }) });
    expect(loadSettings()).toEqual({ ...defaultSettings(), zhuyin: false, hand: 'left', strokeSpeed: 'slow' });
  });

  it('損毀 JSON 與讀取遭拒均回到預設，不讓設定頁崩潰', () => {
    const s = storage({ 'bpmf-settings': '{broken' });
    expect(loadSettings()).toEqual(defaultSettings());
    s.getItem.mockImplementation(() => { throw new Error('read blocked'); });
    expect(loadSettings()).toEqual(defaultSettings());
  });

  it('寫入拒絕不拋錯，已選偏好仍可供這次語音使用且舊存檔未被覆蓋', () => {
    const old = JSON.stringify(defaultSettings());
    const s = storage({ 'bpmf-settings': old });
    s.setItem.mockImplementation(() => { throw new Error('quota'); });
    const wanted = { ...defaultSettings(), voice: false, speed: 'fast' } as const;
    expect(() => saveSettings(wanted)).not.toThrow();
    setCurrentSettings(wanted);
    expect(currentSettings()).toEqual(wanted);
    expect(s.values.get('bpmf-settings')).toBe(old);
    expect(loadSettings()).toEqual(defaultSettings());
  });
});

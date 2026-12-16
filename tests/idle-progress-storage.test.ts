import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyProgress, loadProgress, recordQuiz, saveProgress } from '../src/progress/progress';

const PROGRESS_KEY = 'chinesewords-progress';

function mockStorage(entries: [string, string][] = []) {
  const data = new Map(entries);
  const getItem = vi.fn((key: string) => data.get(key) ?? null);
  const setItem = vi.fn((key: string, value: string) => { data.set(key, value); });
  vi.stubGlobal('localStorage', { getItem, setItem });
  return { data, getItem, setItem };
}

afterEach(() => vi.unstubAllGlobals());

describe('閒置測試：裝置進度存檔', () => {
  it('round-trip: 存檔後可完整讀回進度，其他設定不變', () => {
    const { getItem, setItem, data } = mockStorage([['unrelated-settings', 'keep']]);
    const before = recordQuiz({ ...emptyProgress(), totalSeconds: 42 }, 'test-lesson', 0, 2, [
      { itemIndex: 1, chose: '測' },
    ]);
    saveProgress(before);
    expect(setItem.mock.calls).toEqual([[PROGRESS_KEY, JSON.stringify(before)]]);
    expect(loadProgress()).toEqual(before);
    expect(getItem.mock.calls).toEqual([[PROGRESS_KEY]]);
    expect([...data.keys()].sort()).toEqual([PROGRESS_KEY, 'unrelated-settings'].sort());
    expect(data.get('unrelated-settings')).toBe('keep');
  });

  it('invalid-json: 存檔損壞時仍可開始，不覆寫原資料', () => {
    const invalid = '{"version":1,';
    const { setItem, data } = mockStorage([[PROGRESS_KEY, invalid]]);
    expect(loadProgress()).toEqual(emptyProgress());
    expect(setItem).not.toHaveBeenCalled();
    expect(data.get(PROGRESS_KEY)).toBe(invalid);
  });

  it('quota: 儲存額度不足時不擋學習，也不覆寫已存資料', () => {
    const previous = JSON.stringify({ ...emptyProgress(), totalSeconds: 10 });
    const { data, setItem } = mockStorage([[PROGRESS_KEY, previous]]);
    setItem.mockImplementationOnce(() => { throw new DOMException('quota', 'QuotaExceededError'); });
    expect(() => saveProgress({ ...emptyProgress(), totalSeconds: 20 })).not.toThrow();
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(loadProgress().totalSeconds).toBe(10);
    expect(data.get(PROGRESS_KEY)).toBe(previous);
  });
});

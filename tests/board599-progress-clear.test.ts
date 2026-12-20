import { afterEach, describe, expect, it, vi } from 'vitest';
import { addSeconds, emptyProgress, loadProgress, markGuideSeen, saveProgress } from '../src/progress/progress';

// 看板 #599：進度清除（key 移除）後，前景計時結算不得用舊 fallback 回寫復活；
// 但讀取真的 throw（瀏覽器拒絕）時仍保留當前畫面進度。
describe('進度清除不被前景計時回寫（看板 #599）', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('key 已移除時 loadProgress 回空進度，不回舊 fallback', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    });
    const old = markGuideSeen({ ...emptyProgress(), totalSeconds: 99 }, 'word:k1-01:拍');
    saveProgress(old);
    // QA 重設／清除進度
    localStorage.removeItem('chinesewords-progress');
    // 前景計時結算：updateProgress 以 loadProgress(progressRef.current) 為底再 +秒數存回
    const next = addSeconds(loadProgress(old), 3);
    saveProgress(next);
    expect(next.guidesSeen).toEqual({});
    expect(next.totalSeconds).toBe(3);
    expect(loadProgress(old).guidesSeen).toEqual({});
  });

  it('讀取 throw 時仍保留 fallback（不丟當前星數）', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new DOMException('Synthetic storage unavailable', 'SecurityError'); },
      setItem: () => {},
      removeItem: () => {},
    });
    const current = { ...emptyProgress(), quizStars: { sample: [3] } };
    expect(loadProgress(current).quizStars).toEqual({ sample: [3] });
  });
});

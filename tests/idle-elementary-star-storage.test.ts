import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadProgress, quizStarsOf, recordQuiz, saveProgress } from '../src/progress/progress';
import { isLessonSupportLocked, totalQuizStars } from '../src/support/lesson-access';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'new'];
function stored(last: unknown, extra: unknown[] = []) {
  const quizStars: Record<string, unknown[]> = Object.fromEntries(ids.slice(0, 6).map(id => [id, [3, 3]]));
  quizStars.g = [3, last, ...extra];
  let raw = JSON.stringify({ version: 1, quizStars });
  const setItem = vi.fn((_key: string, value: string) => { raw = value; });
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem });
  return { progress: loadProgress(), setItem };
}
afterEach(() => vi.unstubAllGlobals());

describe('國小本機星數必須維持每段 0～3 顆整數', () => {
  it('39 顆有效星加一筆異常 99 不得提前鎖新課', () => {
    const { progress, setItem } = stored(99);
    expect(quizStarsOf(progress, 'g', 1)).toBe(0);
    expect(totalQuizStars(progress, ids)).toBe(39);
    expect(isLessonSupportLocked(progress, 'new', totalQuizStars(progress, ids))).toBe(false);
    expect(setItem).not.toHaveBeenCalled();
  });
  it('合法第 40 顆仍鎖新課，且原本有星的課可以複習', () => {
    const { progress } = stored(1);
    const total = totalQuizStars(progress, ids);
    expect(total).toBe(40);
    expect(isLessonSupportLocked(progress, 'new', total)).toBe(true);
    expect(isLessonSupportLocked(progress, 'g', total)).toBe(false);
  });
  it('異常小數、超限、字串和 null 不得變成有效星，也不移動後段合法星', () => {
    const { progress } = stored(1.5, [4, '3', null, -1, 3, 2, 1, 0]);
    expect(progress.quizStars.g).toEqual([3, 0, 0, 0, 0, 0, 3, 2, 1, 0]);
  });
  it('壞星數讀回後重新作答可拿正常星，匯出備份亦可讀回', () => {
    const { progress, setItem } = stored(99);
    const result = recordQuiz(progress, 'g', 1, 2, []);
    expect(quizStarsOf(result, 'g', 1)).toBe(2);
    expect(saveProgress(result)).toBe(true);
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(loadProgress()).toEqual(result);
    expect(deserializeProgress(serializeProgress(result))).toEqual(result);
  });
});

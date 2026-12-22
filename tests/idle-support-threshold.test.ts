import { describe, expect, it } from 'vitest';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { emptyProgress, markLearned, recordQuiz } from '../src/progress/progress';
import { isLessonSupportLocked, totalQuizStars } from '../src/support/lesson-access';

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'new'];
function fixture(last: number) {
  const quizStars: Record<string, number[]> = Object.fromEntries(ids.slice(0, 6).map(id => [id, [3, 3]]));
  quizStars.g = [3, last];
  quizStars.retired = [3, 3];
  return deserializeProgress(serializeProgress({ ...emptyProgress(), quizStars }));
}

describe('已知課程星數的福利社門檻', () => {
  it('39顆有效星即使有舊課星數，未開始課仍可開啟；舊資料保留', () => {
    const p = fixture(0);
    const total = totalQuizStars(p, ids);
    expect(total).toBe(39);
    expect(isLessonSupportLocked(p, 'new', total)).toBe(false);
    expect(p.quizStars.retired).toEqual([3, 3]);
  });
  it('40顆有效星時，尚未開始的課才鎖住', () => {
    const p = fixture(1);
    const total = totalQuizStars(p, ids);
    expect(total).toBe(40);
    expect(isLessonSupportLocked(p, 'new', total)).toBe(true);
  });
  it('達40顆後已學過字的課仍可開啟', () => {
    const p = markLearned(fixture(1), 'new', '一');
    expect(isLessonSupportLocked(p, 'new', totalQuizStars(p, ids))).toBe(false);
  });
  it('達40顆後已獲得測驗星星的課仍可開啟', () => {
    const p = recordQuiz(fixture(1), 'new', 0, 1, []);
    expect(isLessonSupportLocked(p, 'new', totalQuizStars(p, ids))).toBe(false);
  });
});

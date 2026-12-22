import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyProgress, learnedCount, loadProgress, recordQuiz, saveProgress, type Progress } from '../src/progress/progress';
import { isLessonSupportLocked, totalQuizStars } from '../src/support/lesson-access';

const stamp = '2026-01-01T00:00:00.000Z';
const validChar = { learnedAt: stamp, writeCount: 2, mistakes: 1, lastPracticedAt: stamp };
const validMistake = { lessonId: 'bpmf-01', quizIndex: 0, itemIndex: 1, chose: 'ㄆ', at: stamp };

function stored(raw: unknown) {
  const text = JSON.stringify(raw);
  const setItem = vi.fn();
  vi.stubGlobal('localStorage', { getItem: () => text, setItem });
  return { setItem, progress: loadProgress() };
}
afterEach(() => vi.unstubAllGlobals());

describe('幼稚園 v1 學習進度異常欄位', () => {
  it('損壞的單字記錄不會讓學習統計崩潰，正常學習記錄保留', () => {
    const { progress, setItem } = stored({ version: 1, chars: { 'bpmf-01': { 'ㄅ': validChar, 'ㄆ': null } } });
    expect(() => learnedCount(progress, 'bpmf-01')).not.toThrow();
    expect(learnedCount(progress, 'bpmf-01')).toBe(1);
    expect(progress.chars['bpmf-01']['ㄅ']).toEqual(validChar);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('壞星數列不使福利社鎖崩潰，保留正常星數與稀疏位置', () => {
    const { progress } = stored({ version: 1, quizStars: { 'bpmf-01': Array(14).fill(3), 'bpmf-02': 'bad', 'bpmf-03': [null, 2] } });
    expect(totalQuizStars(progress)).toBe(44);
    expect(() => isLessonSupportLocked(progress, 'bpmf-02')).not.toThrow();
    expect(isLessonSupportLocked(progress, 'bpmf-02')).toBe(true);
    expect(progress.quizStars['bpmf-03']).toEqual([0, 2]);
  });

  it('壞錯題記錄不阻斷下次測驗，保留正常錯題', () => {
    const { progress } = stored({ version: 1, quizMistakes: [null, validMistake, { chose: 'ㄅ' }] });
    expect(progress.quizMistakes).toEqual([validMistake]);
    expect(recordQuiz(progress, 'bpmf-01', 0, 2, [{ itemIndex: 2, chose: 'ㄅ' }]).quizMistakes).toHaveLength(2);
    const bad = stored({ version: 1, quizMistakes: {} }).progress;
    expect(() => recordQuiz(bad, 'bpmf-01', 0, 2, [])).not.toThrow();
  });

  it('不合法星數、計數與時間不會變成假進度，其他有效欄位保留', () => {
    const { progress } = stored({
      version: 1, chars: { 'bpmf-01': { 'ㄅ': { ...validChar, writeCount: -1, mistakes: 'bad' } } },
      quizStars: { 'bpmf-01': [99, -1, '3', 2] }, storyRead: { 'bpmf-01': true, 'bpmf-02': 'yes' },
      totalSeconds: -50, supporterConfirmed: 'true',
    });
    expect(progress.chars['bpmf-01']['ㄅ']).toEqual({ ...validChar, writeCount: 0, mistakes: 0 });
    expect(progress.quizStars['bpmf-01']).toEqual([0, 0, 0, 2]);
    expect(totalQuizStars(progress)).toBe(2);
    expect(progress.storyRead).toEqual({ 'bpmf-01': true });
    expect(progress.totalSeconds).toBe(0);
    expect(progress.supporterConfirmed).toBeUndefined();
  });

  it('正常資料完整讀回，學習時間及支持註記不被改動', () => {
    const wanted: Progress = { ...emptyProgress(), chars: { 'bpmf-01': { 'ㄅ': validChar } }, quizStars: { 'bpmf-01': [2, 3] }, quizMistakes: [validMistake], storyRead: { 'bpmf-01': true }, totalSeconds: 17, supporterConfirmed: true, restRemindedOn: '2026-01-01' };
    const { progress, setItem } = stored(wanted);
    expect(progress).toEqual(wanted);
    saveProgress(progress);
    expect(JSON.parse(setItem.mock.calls[0][1])).toEqual(wanted);
  });
});

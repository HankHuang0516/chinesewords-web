import { describe, expect, it } from 'vitest';
import { confirmSupporter, isLessonSupportLocked, SUPPORT_COPY, SUPPORT_LOCKED_NOTE } from '../src/support/lesson-access';
import { emptyProgress, markLearned, recordWriting } from '../src/progress/progress';

// 解鎖視窗第一行寫給家長看的話，要跟程式真的怎麼鎖一樣。
describe('解鎖視窗的說明跟規則一致', () => {
  const full = { ...emptyProgress(), quizStars: { 'bpmf-01': Array<number>(14).fill(3) } };
  it('「這一關要加入後才能玩」：滿 40 顆星、還沒學過注音的關鎖住，確認加入後打開', () => {
    expect(SUPPORT_LOCKED_NOTE).toEqual(['這一關要加入後才能玩。', '已經學過注音的關都可以繼續玩。']);
    expect(isLessonSupportLocked(full, 'bpmf-08')).toBe(true);
    expect(isLessonSupportLocked(confirmSupporter(full, true), 'bpmf-08')).toBe(false);
  });
  it('「已經學過注音的關都可以繼續玩」：學過一個就不鎖；只寫過、還沒學完的不算', () => {
    expect(isLessonSupportLocked(markLearned(full, 'bpmf-08', 'ㄛ'), 'bpmf-08')).toBe(false);
    expect(isLessonSupportLocked(recordWriting(full, 'bpmf-08', 'ㄛ', 0), 'bpmf-08')).toBe(true);
  });
  it('Hank 定的那段文案沒有動', () => {
    expect(SUPPORT_COPY).toBe('感謝使用幼稚園ㄅㄆㄇ！我們致力提供許多優質教育服務的功能，但精力有限，需要您的支持。加入我們的「兩隻小豬福利社」，每個月 30 元的教育基金，讓我們繼續為您服務，並且開放更多功能。');
  });
});

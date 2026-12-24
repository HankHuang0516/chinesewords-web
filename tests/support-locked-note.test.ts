import { describe, expect, it } from 'vitest';
import { confirmSupporter, isLessonSupportLocked, SUPPORT_COPY, SUPPORT_LOCKED_NOTE } from '../src/support/lesson-access';
import { emptyProgress, markLearned, recordWriting } from '../src/progress/progress';

// 解鎖視窗第一行寫給家長看的話，要跟程式真的怎麼鎖一樣。
describe('解鎖視窗的說明跟規則一致', () => {
  const full = { ...emptyProgress(), quizStars: { 'k1-01': [3, 3], 'k1-02': Array<number>(12).fill(3) } };
  it('「這一課要加入後才能玩」：滿 40 顆星、還沒學過字的課鎖住，確認加入後打開', () => {
    expect(SUPPORT_LOCKED_NOTE.join('')).toBe('這一課要加入後才能玩。已經學過字的課都可以繼續玩。');
    expect(isLessonSupportLocked(full, 'k1-05')).toBe(true);
    expect(isLessonSupportLocked(confirmSupporter(full, true), 'k1-05')).toBe(false);
  });
  it('「已經學過字的課都可以繼續玩」：學過一個字就不鎖；只寫過、還沒學完的不算，所以不寫「玩過」', () => {
    expect(isLessonSupportLocked(markLearned(full, 'k1-05', '拍'), 'k1-05')).toBe(false);
    expect(isLessonSupportLocked(recordWriting(full, 'k1-05', '拍', 0), 'k1-05')).toBe(true);
  });
  it('Hank 定的那段文案沒有動', () => {
    expect(SUPPORT_COPY).toBe('感謝使用國小認字寫字！我們致力提供許多優質教育服務的功能，但精力有限，需要您的支持。加入我們的「兩隻小豬福利社」，每個月 30 元的教育基金，讓我們繼續為您服務，並且開放更多功能。');
  });
});

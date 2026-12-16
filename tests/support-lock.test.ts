import { expect, test } from 'vitest';
import { emptyProgress, markLearned } from '../src/progress/progress';
import {
  SUPPORT_COPY,
  SUPPORT_STAR_THRESHOLD,
  SUPPORT_URL,
  confirmSupporter,
  isLessonSupportLocked,
  totalQuizStars,
} from '../src/support/lesson-access';

function withStars(total: number) {
  const quizStars: Record<string, number[]> = {};
  let left = total;
  for (let i = 1; i <= 7 && left > 0; i++) {
    const first = Math.min(3, left); left -= first;
    const second = Math.min(3, left); left -= second;
    quizStars[`bpmf-0${i}`] = second > 0 ? [first, second] : [first];
  }
  return markLearned({ ...emptyProgress(), quizStars }, 'bpmf-01', 'ㄅ');
}

test('幼稚園ㄅㄆㄇ 40 顆星福利社鎖：門檻、文案與連結', () => {
  expect(SUPPORT_STAR_THRESHOLD).toBe(40);
  expect(SUPPORT_COPY).toContain('幼稚園ㄅㄆㄇ');
  expect(SUPPORT_COPY).not.toContain('國小認字寫字');
  expect(SUPPORT_URL).toBe('https://www.facebook.com/twopiggyhavefun/subscribe/');
});

test('39 顆不鎖，40 顆只鎖沒玩過的關', () => {
  expect(totalQuizStars(withStars(39))).toBe(39);
  expect(isLessonSupportLocked(withStars(39), 'bpmf-08')).toBe(false);
  expect(totalQuizStars(withStars(40))).toBe(40);
  expect(isLessonSupportLocked(withStars(40), 'bpmf-08')).toBe(true);
  // 玩過的關（學過字或拿過星）不鎖
  expect(isLessonSupportLocked(withStars(40), 'bpmf-01')).toBe(false);
  expect(isLessonSupportLocked(withStars(40), 'bpmf-03')).toBe(false);
});

test('長按確認加入後這台裝置解鎖', () => {
  const unlocked = confirmSupporter(withStars(40), true);
  expect(isLessonSupportLocked(unlocked, 'bpmf-08')).toBe(false);
});

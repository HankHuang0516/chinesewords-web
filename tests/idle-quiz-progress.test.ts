import { expect, test } from 'vitest';
import { emptyProgress, isLearned, learnedCount, markLearned, quizStarsOf, recordQuiz, recordWriting } from '../src/progress/progress';

test('兩課同段測驗的分數彼此獨立，複習舊段不會洗掉其他段', () => {
  let p = recordQuiz(emptyProgress(), 'lesson-a', 0, 3, []);
  p = recordQuiz(p, 'lesson-a', 1, 2, []);
  p = recordQuiz(p, 'lesson-b', 0, 1, []);
  p = recordQuiz(p, 'lesson-a', 0, 1, []);
  expect([quizStarsOf(p, 'lesson-a', 0), quizStarsOf(p, 'lesson-a', 1), quizStarsOf(p, 'lesson-b', 0)]).toEqual([3, 2, 1]);
});

test('先玩第二段不會替第一段記星，且不改寫上一次的進度快照', () => {
  const before = recordQuiz(emptyProgress(), 'lesson-a', 1, 2, []);
  const after = recordQuiz(before, 'lesson-a', 1, 3, []);
  expect(quizStarsOf(after, 'lesson-a', 0)).toBe(0);
  expect(quizStarsOf(after, 'lesson-a', 1)).toBe(3);
  expect(quizStarsOf(before, 'lesson-a', 1)).toBe(2);
});

test('只有描寫不算學完；在同一課完成後也不會替另一課同一個字解鎖', () => {
  const practicing = recordWriting(emptyProgress(), 'lesson-a', '一', 1);
  expect(practicing.chars['lesson-a']['一'].writeCount).toBe(1);
  expect(learnedCount(practicing, 'lesson-a')).toBe(0);
  const finished = markLearned(practicing, 'lesson-a', '一');
  expect(learnedCount(finished, 'lesson-a')).toBe(1);
  expect(isLearned(finished, 'lesson-b', '一')).toBe(false);
});

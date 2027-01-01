import { expect, test } from 'vitest';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { emptyProgress, markLearned } from '../src/progress/progress';
import { confirmSupporter, isLessonSupportLocked, isSupporter } from '../src/support/lesson-access';

test('備份保存本機支持自確認；重匯舊版不會自動解鎖', () => {
  const seed = markLearned({ ...emptyProgress(), quizStars: { done: Array(14).fill(3) } }, 'started', '一');
  const restored = deserializeProgress(serializeProgress(confirmSupporter(seed, true)));
  expect(isSupporter(restored)).toBe(true);
  expect(isLessonSupportLocked(restored, 'new')).toBe(false);
  expect(restored.chars).toEqual(seed.chars);
  expect(restored.quizStars).toEqual(seed.quizStars);
  expect(isLessonSupportLocked(confirmSupporter(restored, false), 'new')).toBe(true);
  const legacy = deserializeProgress(serializeProgress(seed));
  expect(isSupporter(legacy)).toBe(false);
  expect(isLessonSupportLocked(legacy, 'started')).toBe(false);
});

test('拒絕假布林、錯誤版號和損壞星數備份', () => {
  expect(() => deserializeProgress('{"version":1,"supporterConfirmed":"true"}')).toThrow();
  expect(() => deserializeProgress('{"version":1,"quizStars":{"bad":[99]}}')).toThrow();
  expect(() => deserializeProgress('{"version":3}')).toThrow();
});

test('先做第二段留下的空白分數可備份還原', () => {
  const backup = '{"version":1,"quizStars":{"bpmf-01":[null,3]},"supporterConfirmed":true}';
  const progress = deserializeProgress(backup);
  expect(progress.quizStars['bpmf-01']).toEqual([0, 3]);
  expect(isSupporter(progress)).toBe(true);
});

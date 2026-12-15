import { expect, test } from 'vitest';
import {
  companionLine,
  companionLines,
  createCompanionFeedbackRotation,
  elementaryCompanions,
} from '../src/speech/companions';

test('5 位角色各 6 句台詞，檔名跟類別一致', () => {
  expect(Object.keys(companionLines)).toHaveLength(5);
  for (const [role, lines] of Object.entries(companionLines)) {
    expect(lines).toHaveLength(6);
    lines.forEach((text, category) => {
      expect(text.length).toBeGreaterThan(0);
      const line = companionLine(role as keyof typeof companionLines, category);
      expect(line.text).toBe(text);
      expect(line.file).toBe(`companions/${role}/0${category + 1}.mp3.b64`);
    });
  }
});

test('回饋由國小 4 位角色輪替，圓圓不播，類別對應正確', () => {
  const next = createCompanionFeedbackRotation();
  const wrong = Array.from({ length: 4 }, () => next('wrong'));
  expect(wrong.map(line => line.role)).toEqual([...elementaryCompanions]);
  expect(wrong.every(line => line.file.endsWith('/03.mp3.b64'))).toBe(true);
  expect(next('correct').file).toMatch(/\/02\.mp3\.b64$/);
  expect(next('complete').file).toMatch(/\/05\.mp3\.b64$/);
  const roles = new Set(Array.from({ length: 12 }, () => next('correct').role));
  expect(roles.has('yuanyuan')).toBe(false);
});

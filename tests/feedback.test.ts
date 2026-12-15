import { expect, test } from 'vitest';
import { createFeedbackRotation, feedbackLines } from '../src/speech/feedback-manifest';

test('三組回饋輪流播放，整圈都不連續重複，檔名跟清單一致', () => {
  const next = createFeedbackRotation();
  for (const kind of ['wrong', 'correct', 'complete'] as const) {
    const lines = feedbackLines[kind];
    expect(lines.length).toBeGreaterThanOrEqual(5);
    const seven = createFeedbackRotation();
    expect(new Set(Array.from({length: 7}, () => seven(kind).text)).size).toBeGreaterThanOrEqual(3);
    const played = Array.from({ length: lines.length + 1 }, () => next(kind));
    expect(played.slice(0, -1).map(item => item.text)).toEqual([...lines]);
    expect(played[0].file).toBe(`${kind}-01.mp3`);
    expect(played[played.length - 1]).toEqual(played[0]);
    for (let i = 1; i < played.length; i++) expect(played[i].text).not.toEqual(played[i - 1].text);
  }
});

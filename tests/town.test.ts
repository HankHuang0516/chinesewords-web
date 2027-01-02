import { describe, expect, it } from 'vitest';
import { emptyProgress, markLearned } from '../src/progress/progress';
import { townState, shouldRemindRest, markRestReminded, REST_AFTER_SECONDS } from '../src/story/town';
import { createLineRotation, lineCatalog } from '../src/speech/companions';

const lessons = [{ id: 'k1-01', chars: ['一', '二'] }, { id: 'k1-02', chars: ['三'] }];

describe('town story', () => {
  it('lights a sign when a lesson is fully learned, old save compatible', () => {
    let p = emptyProgress();
    expect(townState(p, lessons).litCount).toBe(0);
    p = markLearned(markLearned(p, 'k1-01', '一'), 'k1-01', '二');
    const s = townState(p, lessons);
    expect(s.litCount).toBe(1);
    expect(s.celebration).toBe(false);
    p = markLearned(p, 'k1-02', '三');
    expect(townState(p, lessons).celebration).toBe(true);
  });
  it('rest reminder once per day after 12 minutes', () => {
    // 固定時鐘（看板卡1584）：日期字串只驗同日相等，不隨執行日期改變。
    const st = { playedSeconds: REST_AFTER_SECONDS, remindedOn: null };
    expect(shouldRemindRest(st, '2026-12-16')).toBe(true);
    const done = markRestReminded(st, '2026-12-16');
    expect(shouldRemindRest({ ...done, playedSeconds: REST_AFTER_SECONDS }, '2026-12-16')).toBe(false);
    expect(shouldRemindRest({ playedSeconds: 60, remindedOn: null }, '2026-12-16')).toBe(false);
  });
  it('line rotation never repeats consecutively and lines are short', () => {
    const next = createLineRotation();
    let prev = '';
    for (let i = 0; i < 10; i++) { const line = next('xiaocheng', 'correct'); expect(line).not.toBe(prev); prev = line; }
    for (const cats of Object.values(lineCatalog)) for (const lines of Object.values(cats)) for (const l of lines) expect([...l].length).toBeLessThanOrEqual(24);
  });
});

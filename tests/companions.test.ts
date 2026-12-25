import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  allCompanionLines,
  companionLines,
  createLineRotation,
  firstVisitLine,
  COMPANION_CATEGORIES,
} from '../src/companions/lines';
import { storyProgress, STORY_STAGES } from '../src/companions/story';
import {
  createPlayClock,
  tickPlayClock,
  shouldRemindRest,
  REST_AFTER_MS,
  IDLE_AFTER_MS,
} from '../src/companions/rest';
import { emptyProgress, hasNeverPlayed, markLearned, migrate, type Progress } from '../src/progress/progress';
import { isLessonSupportLocked } from '../src/support/lesson-access';
import type { LessonIndexEntry } from '../src/data/types';

describe('圓圓台詞（lines.md 9 分類）', () => {
  it('數量照規格：5/5/5/5/5/5/3/4/3 共 40 句', () => {
    expect(COMPANION_CATEGORIES.map((c) => companionLines[c].length)).toEqual([
      5, 5, 5, 5, 5, 5, 3, 4, 3,
    ]);
    expect(allCompanionLines).toHaveLength(40);
  });

  it('逐句掃一定不能：≤24 字、≤2 短句、不哭不孤單不威脅不催玩、不誇聰明', () => {
    const banned = ['孤單', '聰明', '連續', '不回來', '哭', '難過', '好簡單', '快一點', '再玩一下'];
    for (const line of allCompanionLines) {
      expect([...line.text].length, line.text).toBeLessThanOrEqual(24);
      const clauses = line.text.split(/[。！？]/).filter((s) => s.trim());
      expect(clauses.length, line.text).toBeLessThanOrEqual(2);
      for (const word of banned) expect(line.text).not.toContain(word);
      // 角色不念注音本身：台詞不含注音符號
      expect(line.text).not.toMatch(/[ㄅ-ㄩ]/);
    }
  });

  it('還沒玩過只自我介紹，不說「你捏的我」；學過、測驗過、讀過故事就算玩過', () => {
    expect(firstVisitLine.text).toBe('你好，我是圓圓！');
    // 圓圓的錄音：檔案在、index.json 有這一句
    expect(firstVisitLine.file).toBe('greeting-first.mp3.b64');
    const dir = 'public/voice/companions/yuanyuan';
    expect(readFileSync(`${dir}/${firstVisitLine.file}`, 'utf8').length).toBeGreaterThan(10_000);
    expect(JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')).lines).toContainEqual({
      slug: 'greeting-first', text: firstVisitLine.text, file: firstVisitLine.file,
    });
    const p = emptyProgress();
    expect(hasNeverPlayed(p)).toBe(true);
    expect(hasNeverPlayed(markLearned(p, 'bpmf-01', 'ㄅ'))).toBe(false);
    expect(hasNeverPlayed({ ...p, quizStars: { 'bpmf-01': [1] } })).toBe(false);
    expect(hasNeverPlayed({ ...p, storyRead: { 'bpmf-01': true } })).toBe(false);
  });

  it('音檔檔名唯一且照分類序號', () => {
    const files = allCompanionLines.map((l) => l.file);
    expect(new Set(files).size).toBe(40);
    expect(companionLines.greeting[0].file).toBe('greeting-01.mp3.b64');
    expect(companionLines.story[2].file).toBe('story-03.mp3.b64');
  });

  it('輪替不連續重複，輪完一圈回到開頭', () => {
    const next = createLineRotation(0);
    for (const category of COMPANION_CATEGORIES) {
      const picked = Array.from({ length: companionLines[category].length * 2 }, () =>
        next(category),
      );
      for (let i = 1; i < picked.length; i++) {
        expect(picked[i].text).not.toBe(picked[i - 1].text);
      }
    }
  });
});

const lesson = (id: string, n: number, chars: string): LessonIndexEntry => ({
  id, term: '上', lesson: n, title: id, chars, ready: true,
});
const LESSONS = Array.from({ length: 10 }, (_, i) =>
  lesson(`bpmf-${String(i + 1).padStart(2, '0')}`, i + 1, 'ㄅㄆㄇ'),
);
function learnedProgress(groups: number): Progress {
  const p = emptyProgress();
  for (let g = 0; g < groups; g++) {
    p.chars[LESSONS[g].id] = Object.fromEntries(
      [...LESSONS[g].chars].map((c) => [
        c,
        { learnedAt: '2026-12-16T00:00:00.000Z', writeCount: 1, mistakes: 0, lastPracticedAt: '2026-12-16T00:00:00.000Z' },
      ]),
    );
  }
  return p;
}

describe('主線故事本領', () => {
  it('逐組完成多一個本領，順序照 story.md', () => {
    expect(STORY_STAGES.map((s) => s.ability)).toEqual([
      '揮手', '跳', '轉圈', '拍手', '抱抱', '搖一搖', '唱歌', '跳舞', '開大門', '謝謝揮手',
    ]);
    for (let g = 0; g <= 10; g++) {
      const s = storyProgress(learnedProgress(g), LESSONS);
      expect(s.completedGroups).toBe(g);
      expect(s.abilities).toHaveLength(g);
      expect(s.nextAbility).toBe(g < 10 ? STORY_STAGES[g].ability : null);
    }
  });

  it('currentSegment 時態：未完成用「想學」敘述、全完成用最後一段', () => {
    // 10 組未完成敘述一致：都含「想學」、都不寫成已「學會」
    for (const stage of STORY_STAGES) {
      expect(stage.upcomingSegment).toContain('想學');
      expect(stage.upcomingSegment).not.toContain('學會');
    }
    for (let g = 0; g < 10; g++) {
      const s = storyProgress(learnedProgress(g), LESSONS);
      expect(s.currentSegment).toBe(STORY_STAGES[g].upcomingSegment);
      expect(s.currentSegment).not.toContain(`學會${s.nextAbility}`);
    }
    // 退回案例：學會 3 組時拍手還沒學會，不可顯示「學會拍手」
    const s3 = storyProgress(learnedProgress(3), LESSONS);
    expect(s3.currentSegment).toBe('下一站野餐，圓圓想學拍手。');
    expect(s3.nextAbility).toBe('拍手');
    // 全完成：已完成敘述的最後一段，nextAbility 為 null
    const s10 = storyProgress(learnedProgress(10), LESSONS);
    expect(s10.currentSegment).toBe('圓圓謝謝你，揮揮手說再見。');
    expect(s10.currentSegment).toBe(STORY_STAGES[9].segment);
    expect(s10.nextAbility).toBeNull();
  });

  it('跳組不灌水：一組沒學完，後面學完也不算', () => {
    const p = learnedProgress(0);
    p.chars[LESSONS[2].id] = learnedProgress(3).chars[LESSONS[2].id];
    expect(storyProgress(p, LESSONS).completedGroups).toBe(0);
  });

  it('舊存檔相容：無新欄位的 v1 存檔 migrate 不壞、本領照推導', () => {
    const old = JSON.parse(JSON.stringify(learnedProgress(2)));
    delete old.restRemindedOn;
    const migrated = migrate(old);
    expect(storyProgress(migrated, LESSONS).abilities).toEqual(['揮手', '跳']);
    expect(migrate(null)).toEqual(emptyProgress());
    expect(migrate({ version: 99 })).toEqual(emptyProgress());
  });

  it('40 顆星福利社鎖不回歸', () => {
    const p = learnedProgress(1);
    p.quizStars = { [LESSONS[0].id]: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1] }; // 40
    expect(isLessonSupportLocked(p, LESSONS[5].id)).toBe(true); // 沒學過的新課鎖
    expect(isLessonSupportLocked(p, LESSONS[0].id)).toBe(false); // 學過的不鎖
    p.supporterConfirmed = true;
    expect(isLessonSupportLocked(p, LESSONS[5].id)).toBe(false);
  });
});

describe('休息提醒時鐘（可控時鐘）', () => {
  const MIN = 60 * 1000;
  function play(minutes: number, opts: { visible?: boolean; interactEveryMin?: number } = {}) {
    let clock = createPlayClock(0);
    clock = tickPlayClock(clock, 0, true, true);
    const step = 10 * 1000;
    for (let t = step; t <= minutes * MIN; t += step) {
      const interacted = opts.interactEveryMin
        ? t % (opts.interactEveryMin * MIN) === 0
        : true;
      clock = tickPlayClock(clock, t, opts.visible ?? true, interacted);
    }
    return clock;
  }

  it('實際遊玩 12 分鐘觸發（10–15 分鐘規格內），11 分鐘不觸發', () => {
    expect(REST_AFTER_MS).toBeGreaterThanOrEqual(10 * MIN);
    expect(REST_AFTER_MS).toBeLessThanOrEqual(15 * MIN);
    expect(shouldRemindRest(play(11), undefined, '2026-12-16')).toBe(false);
    expect(shouldRemindRest(play(12), undefined, '2026-12-16')).toBe(true);
  });

  it('閒置不灌水：開著不碰 30 分鐘只計閒置門檻內', () => {
    let clock = createPlayClock(0);
    clock = tickPlayClock(clock, 0, true, true);
    for (let t = 10 * 1000; t <= 30 * MIN; t += 10 * 1000) {
      clock = tickPlayClock(clock, t, true, false);
    }
    expect(clock.activeMs).toBeLessThanOrEqual(IDLE_AFTER_MS);
    expect(shouldRemindRest(clock, undefined, '2026-12-16')).toBe(false);
  });

  it('切背景不計時', () => {
    const clock = play(30, { visible: false });
    expect(clock.activeMs).toBe(0);
    expect(shouldRemindRest(clock, undefined, '2026-12-16')).toBe(false);
  });

  it('同日只提醒一次，隔天可再提醒', () => {
    const clock = play(12);
    expect(shouldRemindRest(clock, '2026-12-16', '2026-12-16')).toBe(false);
    expect(shouldRemindRest(clock, '2026-12-16', '2026-12-17')).toBe(true);
  });
});

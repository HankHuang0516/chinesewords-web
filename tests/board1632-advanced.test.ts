import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ADVANCED_LEVELS, ADVANCED_VOICE_TEXT, answerAdvanced, starsForCorrect, suggestedAdvancedLevel } from '../src/data/advanced';
import { emptyProgress, hasStarted, markStarted, migrate, recordQuiz } from '../src/progress/progress';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { isLessonSupportLocked } from '../src/support/lesson-access';

describe('看板卡 1632 11–20 基礎', () => {
  it('10 關連續、一般關 10 題、魔王 12 題（2 示範＋兩輪各 5 正式）、11–14 音圖齊開 ready', () => {
    expect(ADVANCED_LEVELS.map((l) => l.lesson)).toEqual([11,12,13,14,15,16,17,18,19,20]);
    for (const l of ADVANCED_LEVELS) {
      expect(l.ready).toBe(l.lesson <= 14);
      expect(l.questions).toHaveLength(l.lesson === 15 || l.lesson === 20 ? 12 : 10);
      expect(l.questions.filter((q) => q.demo)).toHaveLength(2);
      expect(l.questions.filter((q) => !q.demo)).toHaveLength(
        l.lesson === 15 || l.lesson === 20 ? 10 : 8);
      expect(new Set(l.questions.map((q) => q.id)).size).toBe(l.questions.length);
      for (const q of l.questions) expect(q.options.some((o) => o.id === q.answerId)).toBe(true);
    }
  });
  it('12/13 詞組配對、魔王混合兩輪、答案洗牌、選項不重複', () => {
    const targets = (n: number) => ADVANCED_LEVELS.find((l) => l.lesson === n)!.questions.map((q) => q.target);
    // Mac 21:53 裁定：罵沒過不再錄，第 11 關拿掉媽／罵，三組撐 10 題。
    expect(targets(11)).toEqual(['湯','燙','包','抱','豬','柱','湯','抱','豬','燙']);
    const l11 = ADVANCED_LEVELS.find((l) => l.lesson === 11)!;
    expect(JSON.stringify(l11)).not.toContain('媽');
    expect(JSON.stringify(l11)).not.toContain('罵');
    expect(l11.questions.filter((q) => !q.demo && !q.zhuyin.endsWith('ˋ'))).toHaveLength(4);
    expect(l11.questions.filter((q) => !q.demo && q.zhuyin.endsWith('ˋ'))).toHaveLength(4);
    // 全 11–20 關不再需要罵的錄音 W11-02；媽／麻／馬已過，12／13 照用媽。
    expect(JSON.stringify(ADVANCED_LEVELS)).not.toContain('罵');
    expect(ADVANCED_VOICE_TEXT['W11-02']).toBeUndefined();
    expect(targets(14)).toEqual(['媽','抱','湯','燙','麻','糖','馬','躺','包','豬']);
    // Mac 23:20：爬／髮沒過，第 16 關改巴趴媽發爸怕，ㄅㄆㄇㄈ都有。
    expect(targets(16)).toEqual(['巴','趴','媽','發','爸','怕','媽','發','爸','巴']);
    const l16 = ADVANCED_LEVELS.find((l) => l.lesson === 16)!;
    expect(JSON.stringify(l16)).not.toContain('爬');
    expect(JSON.stringify(l16)).not.toContain('髮');
    expect(new Set(l16.questions.map((q) => q.blocks?.[0]))).toEqual(new Set(['ㄅ','ㄆ','ㄇ','ㄈ']));
    expect(ADVANCED_VOICE_TEXT['W16-02']).toBe('怕');
    expect(l16.ready).toBe(false);
    expect(targets(12)).toEqual(['媽','麻','湯','糖','包','薄','豬','竹','包','豬']);
    expect(targets(13)).toEqual(['媽','馬','湯','躺','包','寶','豬','煮','包','豬']);
    for (const boss of [15, 20]) {
      const qs = ADVANCED_LEVELS.find((l) => l.lesson === boss)!.questions;
      expect(qs).toHaveLength(12);
      expect(qs.slice(0, 2).every((q) => q.demo && q.round === undefined)).toBe(true);
      expect(qs.filter((q) => q.round === 1 && !q.demo)).toHaveLength(5);
      expect(qs.filter((q) => q.round === 2 && !q.demo)).toHaveLength(5);
    }
    let first = 0; let total = 0;
    for (const l of ADVANCED_LEVELS) for (const q of l.questions) {
      expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
      total++; if (q.options[0].id === q.answerId) first++;
    }
    expect(first).toBeLessThan(total / 2);
    const l14 = ADVANCED_LEVELS.find((l) => l.lesson === 14)!;
    expect(l14.questions.every((q) => q.followVoiceId === 'P06' && q.toneNameVoiceId?.startsWith('T14-'))).toBe(true);
  });
  it('Mac 47 檔定案：豬組、趴、19 關教育部單音、薄只考ㄅㄠˊ', () => {
    const text = JSON.stringify(ADVANCED_LEVELS);
    for (const w of ['豬','柱','竹','煮','趴']) expect(text).toContain(w);
    for (const w of ['匪','葩','ㄅㄛˊ']) expect(text).not.toContain(w);
    const l19 = ADVANCED_LEVELS.find((l) => l.lesson === 19)!;
    expect(l19.questions.slice(0, 7).map((q) => q.targetVoiceId))
      .toEqual(['SYM-ㄓ','SYM-ㄔ','SYM-ㄕ','W19-04','SYM-ㄗ','W19-06','SYM-ㄙ']);
    expect(text).toContain('ㄅㄠˊ');
  });
  it('選項 artId 對應檔存在（.webp 或待解碼 .webp.b64），ready 開關不破圖', () => {
    const artIds = new Set<string>();
    for (const l of ADVANCED_LEVELS) for (const q of l.questions)
      for (const o of q.options) if (o.artId) artIds.add(o.artId);
    expect(artIds.size).toBeGreaterThan(0);
    for (const artId of artIds) {
      const base = `public/art/${artId}.webp`;
      expect(existsSync(base) || existsSync(`${base}.b64`), artId).toBe(true);
    }
  });
  it('評星與提示階梯：示範／語音故障不扣心', () => {
    expect([0,1,2,3,4,5,8].map(starsForCorrect)).toEqual([0,1,1,2,2,3,3]);
    const q = ADVANCED_LEVELS[0].questions[2];
    let r = answerAdvanced({ hearts: 5, correct: 0, mistakes: [], hint: 0 }, q, '錯');
    expect(r.state).toMatchObject({ hearts: 4, hint: 1, mistakes: [q.id] });
    r = answerAdvanced(r.state, q, '錯', true);
    expect(r.state.hearts).toBe(4);
    const demo = ADVANCED_LEVELS[0].questions[0];
    expect(answerAdvanced({ hearts: 5, correct: 0, mistakes: [], hint: 0 }, demo, '錯').state.hearts).toBe(5);
  });
  it('舊存檔相容：1–10 進度保留、startedAt 往返、已開始不被 40 星鎖', () => {
    const old = migrate({ version: 1, chars: { 'bpmf-01': { 'ㄅ': { learnedAt: 'x', writeCount: 1, mistakes: 0, lastPracticedAt: 'x' } } },
      quizStars: { 'bpmf-01': [3] }, quizMistakes: [], storyRead: {}, totalSeconds: 9 });
    expect(old.quizStars['bpmf-01']).toEqual([3]);
    expect(old.startedAt).toBeUndefined();
    const started = markStarted(old, 'bpmf-11');
    expect(hasStarted(started, 'bpmf-11')).toBe(true);
    expect(deserializeProgress(serializeProgress(started)).startedAt).toEqual(started.startedAt);
    expect(isLessonSupportLocked(started, 'bpmf-11', 40)).toBe(false);
    expect(isLessonSupportLocked(started, 'bpmf-12', 40)).toBe(true);
    expect(isLessonSupportLocked(old, 'bpmf-01', 40)).toBe(false);
  });
  it('唯一評星槽取最佳、建議下一關不硬鎖', () => {
    let p = recordQuiz(emptyProgress(), 'bpmf-11', 0, 2, []);
    p = recordQuiz(p, 'bpmf-11', 0, 1, []);
    expect(p.quizStars['bpmf-11']).toEqual([2]);
    expect(suggestedAdvancedLevel(p.quizStars)).toBe('bpmf-12');
    expect(suggestedAdvancedLevel({})).toBe('bpmf-11');
  });
});

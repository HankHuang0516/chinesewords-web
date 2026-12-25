import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { emptyProgress, loadProgress, saveProgress } from '../src/progress/progress';
import {
  applyScore,
  createSession,
  loadExamSession,
  saveExamSession,
} from '../src/exam-review/review';

// 看板 #1007（qa-playbook#168）：家長清除全部進度、匯出、匯入都要涵蓋
// 總複習成績（exam session，獨立 localStorage key），舊匯出檔仍可匯入。
describe('總複習成績清除／匯出／匯入（看板 #1007）', () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubStorage() {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    });
    return store;
  }

  function scoredSession() {
    const session = createSession('hanlin', 3, '上', 'midterm', { from: 1, to: 6 }, [
      { char: '貓', lessonId: 'sample-l01', lesson: 1 },
      { char: '狗', lessonId: 'sample-l01', lesson: 1 },
    ], 42);
    return applyScore(session, '貓', 90);
  }

  it('匯出含總複習成績，匯入還原總複習成績', () => {
    stubStorage();
    saveProgress({ ...emptyProgress(), totalSeconds: 120 });
    saveExamSession(scoredSession());

    const exported = serializeProgress(loadProgress());
    const parsed = JSON.parse(exported);
    expect(parsed.examReviewSession?.records?.['貓']?.best).toBe(90);

    // 換一台裝置：進度與總複習都沒有，匯入後兩者都要回來。
    stubStorage();
    const restored = deserializeProgress(exported);
    saveProgress(restored);
    saveExamSession((restored as { examReviewSession?: unknown }).examReviewSession as never ?? null);
    expect(loadProgress().totalSeconds).toBe(120);
    expect(loadExamSession()?.records['貓'].best).toBe(90);
  });

  it('舊匯出檔（沒有總複習欄位）仍可匯入，且不留舊成績', () => {
    stubStorage();
    saveExamSession(scoredSession());
    const legacy = JSON.stringify({ ...emptyProgress(), totalSeconds: 30 });
    const restored = deserializeProgress(legacy);
    expect(restored.totalSeconds).toBe(30);
    expect((restored as { examReviewSession?: unknown }).examReviewSession ?? null).toBeNull();
  });

  it('壞掉的總複習欄位視為無效備份', () => {
    stubStorage();
    const bad = JSON.stringify({ ...emptyProgress(), examReviewSession: { records: 'nope' } });
    expect(() => deserializeProgress(bad)).toThrow('INVALID_PROGRESS_BACKUP');
  });

  it('家長清除全部進度與匯入在 App 有接上總複習 session', () => {
    const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
    // 清除成功後要一併清掉總複習成績；匯入成功後要還原備份裡的總複習成績。
    expect(app).toMatch(/onClearProgress=\{\(\) => \{[^}]*saveExamSession\(null\)/s);
    expect(app).toMatch(/onRestoreProgress=\{\(p\) => \{[^}]*saveExamSession\(p\.examReviewSession \?\? null\)/s);
  });
});

import { describe, expect, it } from 'vitest';
import { createSession, traceScopeKey, type TraceStage } from '../src/exam-review/review';
import { deserializeProgress, serializeProgress } from '../src/progress/backup';
import { emptyProgress } from '../src/progress/progress';

const session = createSession('kangxuan', 1, '上', 'custom', { from: 0, to: 0 },
  [{ char: '一', lessonId: 'k1-00', lesson: 0 }, { char: '二', lessonId: 'k1-00', lesson: 0 }], 42, [0]);
const valid: TraceStage = { phase: 'tracing', scopeKey: traceScopeKey(session.publisher, session.grade, session.term, session.exam),
  chars: Object.keys(session.records), reps: 2, index: 0, rep: 1 };
const restore = (traceStage: unknown) => deserializeProgress(JSON.stringify({version: 1, examSession: {...session, traceStage}}));

describe('總複習描寫階段備份', () => {
  it('合法與舊版存檔可讀且保持進度', () => {
    for (const phase of ['tracing', 'writing', 'submitted'] as const) {
      const examSession = {...session, traceStage: {...valid, phase}};
      expect(deserializeProgress(serializeProgress({...emptyProgress(), examSession})).examSession).toEqual(examSession);
    }
    expect(restore(undefined).examSession).toEqual(session);
    expect(restore(null).examSession?.traceStage).toBeNull();
  });
  it.each([
    ['錯誤階段', {...valid, phase: 'unknown'}],
    ['非整數字位置', {...valid, index: 0.5}],
    ['非整數遍數位置', {...valid, rep: 0.5}],
    ['字單不是陣列', {...valid, chars: '一二'}],
    ['不同字單', {...valid, chars: ['一','三']}],
    ['不同範圍', {...valid, scopeKey: 'nani|1|上|custom'}],
    ['超出遍數限制', {...valid, reps: 6}],
  ])('拒絕損壞描寫存檔：%s', (_, stage) => {
    expect(() => restore(stage)).toThrow('INVALID_PROGRESS_BACKUP');
  });
});

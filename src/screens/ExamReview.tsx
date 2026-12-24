import { useEffect, useMemo, useRef, useState } from 'react';
import type { CharData, LessonIndex } from '../data/types';
import { loadLesson } from '../data/load';
import { Art } from '../art/Art';
import { GRADE_NAMES } from './ClayEntry';
import { DictationRecall } from './DictationRecall';
import {
  applyScore, collectCustomScope, collectScope, createSession, customKey,
  defaultRange, effectiveRange, loadExamSession, loadExamSettings, nextRound,
  pickableLessons, rangeKey, roundSummary, saveExamSession, saveExamSettings,
  type ExamKind, type ExamMode, type ExamSession, type ExamSettings, type Term,
} from '../exam-review/review';
import './exam-review.css';

// 看板 #952：期中／期末考總複習。入口在首頁年級列下方整寬橫幅（Hank 回 A 定案）。
const PUBLISHERS = [
  { id: 'kangxuan', name: '康軒版' },
  { id: 'nani', name: '南一版' },
  { id: 'hanlin', name: '翰林版' },
] as const;

type Phase = 'select' | 'writing' | 'round-end' | 'report';

const lessonLabel = (n: number) => (n === 0 ? '首課' : `第${n}課`);
const examLabel = (s: ExamSession) => (s.exam === 'custom'
  ? `家長客製化（${(s.lessons ?? []).map(lessonLabel).join('、')}）`
  : s.exam === 'midterm' ? '期中' : '期末');

export function ExamRangeSettings({ index }: { index: LessonIndex }) {
  const [settings, setSettings] = useState<ExamSettings>(loadExamSettings);
  const [publisher, setPublisher] = useState<string>('kangxuan');
  const [grade, setGrade] = useState(3);
  const [term, setTerm] = useState<Term>('上');
  const update = (next: ExamSettings) => { setSettings(next); saveExamSettings(next); };
  const row = (exam: ExamKind, label: string) => {
    const range = effectiveRange(settings, publisher, grade, term, exam);
    if (!range) return (
      <div className="exam-set-row" key={exam}><span>{label}</span><span>無期中考</span></div>
    );
    const scope = collectScope(index, publisher, grade, term, range);
    const setRange = (from: number, to: number) => update({
      ...settings,
      ranges: {
        ...settings.ranges,
        [rangeKey(publisher, grade, term, exam)]: {
          from: Math.max(0, Math.min(from, to)),
          to: Math.max(from, Math.min(12, to)),
        },
      },
    });
    return (
      <div className="exam-set-row" key={exam} data-testid={`exam-range-${exam}`}>
        <span>{label}</span>
        <span className="exam-stepper">
          <button type="button" aria-label={`${label}起始課減一`} onClick={() => setRange(range.from - 1, range.to)}>−</button>
          <b>第{range.from}–{range.to}課</b>
          <button type="button" aria-label={`${label}結束課加一`} onClick={() => setRange(range.from, range.to + 1)}>＋</button>
        </span>
        <span data-testid={`exam-count-${exam}`}>{scope.preparing ? '資料準備中' : `${scope.chars.length} 字`}</span>
      </div>
    );
  };
  return (
    <section className="exam-settings" data-testid="exam-settings" aria-label="考試範圍設定">
      <h2>期中／期末考試範圍</h2>
      <div className="exam-chips" role="group" aria-label="選版本">
        {PUBLISHERS.map((p) => (
          <button key={p.id} type="button" className={`exam-chip${publisher === p.id ? ' on' : ''}`}
            aria-pressed={publisher === p.id} onClick={() => setPublisher(p.id)}>{p.name}</button>
        ))}
      </div>
      <div className="exam-chips" role="group" aria-label="選年級學期">
        {[1, 2, 3, 4, 5, 6].map((g) => (['上', '下'] as Term[]).map((t) => (
          <button key={`${g}${t}`} type="button"
            className={`exam-chip${grade === g && term === t ? ' on' : ''}`}
            aria-pressed={grade === g && term === t}
            onClick={() => { setGrade(g); setTerm(t); }}>
            {GRADE_NAMES[g - 1]}年級{t}
          </button>
        )))}
      </div>
      {row('midterm', '期中範圍')}
      {row('final', '期末範圍')}
      <label className="exam-check">
        <input type="checkbox" data-testid="exam-grade6-lesson9"
          aria-label="六年級下學期第九課納入期末考"
          checked={settings.grade6Lesson9}
          onChange={(e) => update({ ...settings, grade6Lesson9: e.target.checked })} />
        六下第九課納入期末考
      </label>
      <p className="exam-note">
        預設照全年級統計：一年級上學期無期中考、期末第一冊全；二到五與六上期中第1–6課、期末第7–12課；
        六下期中第1–5課、期末第6–8課。調整後字數即時重算並自動保存。
      </p>
    </section>
  );
}

export function ExamReview({ index, onBack }: { index: LessonIndex; onBack: () => void }) {
  const [settings, setSettings] = useState<ExamSettings>(loadExamSettings);
  const [publisher, setPublisher] = useState<string>('kangxuan');
  const [grade, setGrade] = useState(1);
  const [term, setTerm] = useState<Term>('上');
  const [exam, setExam] = useState<ExamMode>('final');
  const selectScrollY = useRef(0);
  const [phase, setPhase] = useState<Phase>('select');
  const [session, setSession] = useState<ExamSession | null>(() => loadExamSession());
  const [charData, setCharData] = useState<Record<string, CharData>>({});
  const [loading, setLoading] = useState(false);

  const range = exam === 'custom' ? null : effectiveRange(settings, publisher, grade, term, exam);
  const lessons = useMemo(
    () => pickableLessons(index, publisher, grade, term),
    [index, publisher, grade, term],
  );
  const picked = useMemo(
    () => (settings.customLessons?.[customKey(publisher, grade, term)] ?? [])
      .filter((n) => lessons.some((l) => l.lesson === n && l.ready)),
    [settings, publisher, grade, term, lessons],
  );
  const setPicked = (next: number[]) => {
    const sorted = [...new Set(next)].sort((a, b) => a - b);
    const updated = {
      ...settings,
      customLessons: { ...(settings.customLessons ?? {}), [customKey(publisher, grade, term)]: sorted },
    };
    setSettings(updated);
    saveExamSettings(updated);
  };
  const scope = useMemo(
    () => (exam === 'custom'
      ? collectCustomScope(index, publisher, grade, term, picked)
      : range ? collectScope(index, publisher, grade, term, range) : null),
    [index, publisher, grade, term, exam, picked, range?.from, range?.to], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const persist = (s: ExamSession | null) => { setSession(s); saveExamSession(s); };

  const loadChars = async (s: ExamSession) => {
    setLoading(true);
    const lessonIds = [...new Set(Object.values(s.records).map((r) => r.lessonId))];
    const lessons = await Promise.all(lessonIds.map((id) => loadLesson(id).catch(() => null)));
    const map: Record<string, CharData> = {};
    for (const lesson of lessons) {
      if (!lesson) continue;
      for (const c of lesson.chars) if (s.records[c.char]) map[c.char] = c;
    }
    setCharData(map);
    setLoading(false);
  };

  const start = async (resume: boolean) => {
    let s = resume ? session : null;
    if (!s || s.finished) {
      if (!scope || scope.preparing || scope.chars.length === 0) return;
      if (exam === 'custom') {
        if (picked.length === 0) return;
        s = createSession(publisher, grade, term, 'custom',
          { from: Math.min(...picked), to: Math.max(...picked) }, scope.chars,
          Date.now(), picked);
      } else {
        if (!range) return;
        s = createSession(publisher, grade, term, exam, range, scope.chars);
      }
    }
    selectScrollY.current = window.scrollY;
    persist(s);
    await loadChars(s);
    // 看板 #979：開始寫加一筆瀏覽紀錄，返回先回選範圍（保留選擇），
    // 再返回才回上一層，不跳級回首頁。
    window.history.pushState({ examReview: 'writing' }, '');
    setPhase(s.cursor >= s.queue.length ? 'round-end' : 'writing');
  };

  useEffect(() => {
    const onPop = () => {
      setPhase(prev => (prev === 'select' ? prev : 'select'));
      // #986 返回選範圍：勾選保留（settings 已保存），捲動位置還原。
      requestAnimationFrame(() => window.scrollTo(0, selectScrollY.current));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    // 佇列已寫完卻還在 writing（例如舊存檔）→ 直接結算，不卡載入中。
    if (phase === 'writing' && session && session.cursor >= session.queue.length) {
      setPhase('round-end');
      return;
    }
    if (phase === 'writing' && session && Object.keys(charData).length === 0 && !loading) {
      void loadChars(session);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const header = (title: string) => (
    <header className="topbar">
      <button type="button" className="round-btn" data-ui="icon-btn" aria-label="回首頁"
        data-testid="btn-exam-back" onClick={onBack}>
        <Art id="ui/stage-skins/back" alt="左箭頭" decorative />
      </button>
      <h1 className="map-title">{title}</h1>
      <span aria-hidden />
    </header>
  );

  if (phase === 'writing' && session) {
    const char = session.queue[session.cursor];
    const data = char ? charData[char] : undefined;
    const doneCount = Object.values(session.records).filter((r) => r.done).length;
    const total = Object.keys(session.records).length;
    return (
      <div className="exam-wrap">
        <p className="exam-progress" data-testid="exam-progress" role="status">
          {GRADE_NAMES[session.grade - 1]}年級{session.term}・{examLabel(session)}總複習
          第 {session.round} 輪・進度 {session.cursor}/{session.queue.length}・已過 {doneCount}/{total}
        </p>
        {loading || !data ? (
          <main className="screen center-screen"><p role="status">載入中…</p></main>
        ) : (
          <DictationRecall
            key={`${session.round}-${session.cursor}-${char}`}
            data={data}
            guideKey="exam-review"
            guideSeen
            onGuideSeen={() => undefined}
            isRepeat={session.round > 1}
            canReappear
            onResult={(score) => {
              const s = applyScore(session, char, score);
              persist(s);
              // 最後一字交卷 cursor 已到 queue.length：直接進結算。
              // 不轉的話 writing 畫面 queue[cursor] 為 undefined 顯示
              // 「載入中…」、本元件被卸載 onNext 永不呼叫（看板 #952）。
              if (s.cursor >= s.queue.length) setPhase('round-end');
            }}
            onNext={() => {
              const s = loadExamSession() ?? session;
              if (s.cursor >= s.queue.length) setPhase('round-end');
              else setSession(s);
            }}
            onBackToMap={() => window.history.back()}
          />
        )}
      </div>
    );
  }

  if (phase === 'round-end' && session) {
    const summary = roundSummary(session);
    const finished = summary.rewrite.length === 0;
    return (
      <main className="screen exam-screen">
        {header(finished ? '全部寫完了！' : `第 ${summary.round} 輪完成！`)}
        <section className="exam-card center" data-testid="exam-round-end">
          <p className="exam-score">{summary.average}</p>
          <p>平均匹配度（最高分計）</p>
          <div className="exam-row"><span>高分過（80 分以上噴彩帶）</span><b>{summary.confetti} 字</b></div>
          <div className="exam-row"><span>算過（60–79 分）</span><b>{summary.pass} 字</b></div>
          <div className="exam-row"><span>下一輪重寫（60 分以下）</span><b>{summary.rewrite.length} 字</b></div>
          {summary.rewrite.length > 0 && (
            <div className="exam-chips center">
              {summary.rewrite.map((c) => (
                <span key={c} className="exam-chip">{c} {session.records[c].best ?? 0}</span>
              ))}
            </div>
          )}
          {finished ? (
            <button type="button" className="exam-big" data-testid="exam-to-report"
              onClick={() => { persist({ ...session, finished: true }); setPhase('report'); }}>
              看成績單
            </button>
          ) : (
            <button type="button" className="exam-big" data-testid="exam-next-round"
              onClick={() => { const s = nextRound(session); persist(s); setPhase('writing'); }}>
              開始第 {summary.round + 1} 輪
              <small>只重寫這 {summary.rewrite.length} 個字，寫完才算完成</small>
            </button>
          )}
        </section>
      </main>
    );
  }

  if (phase === 'report' && session) {
    const recs = Object.values(session.records);
    return (
      <main className="screen exam-screen">
        {header('總複習成績單')}
        <section className="exam-card" data-testid="exam-report">
          <p className="exam-note">
            {GRADE_NAMES[session.grade - 1]}年級{session.term}學期・
            {session.exam === 'custom'
              ? examLabel(session)
              : `${session.exam === 'midterm' ? '期中' : '期末'}（第${session.range.from}–${session.range.to}課）`}・
            共 {recs.length} 字・{session.round} 輪
          </p>
          <div className="exam-row"><span>一次過</span><b>{recs.filter((r) => r.done && r.rewrites === 0).length} 字</b></div>
          <div className="exam-row"><span>重寫後過</span><b>{recs.filter((r) => r.done && r.rewrites > 0).length} 字</b></div>
          <div className="exam-row"><span>高分（80 分以上）</span><b>{recs.filter((r) => (r.best ?? 0) >= 80).length} 字</b></div>
          <table className="exam-table">
            <thead><tr><th>字</th><th>首次</th><th>最高</th><th>重寫</th><th>結果</th></tr></thead>
            <tbody>
              {recs.map((r) => (
                <tr key={r.char}>
                  <td>{r.char}</td><td>{r.first ?? '—'}</td><td>{r.best ?? '—'}</td>
                  <td>{r.rewrites} 次</td>
                  <td>{!r.done ? '待重寫' : (r.best ?? 0) >= 80 ? '高分過' : '算過'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="exam-big" onClick={onBack}>回首頁</button>
        </section>
      </main>
    );
  }

  const resumable = session && !session.finished;
  return (
    <main className="screen exam-screen">
      {header('總複習・選範圍')}
      <section className="exam-card" data-testid="exam-select">
        {resumable && (
          <button type="button" className="exam-big" data-testid="exam-resume" onClick={() => void start(true)}>
            繼續上次進度
            <small>
              {GRADE_NAMES[session.grade - 1]}年級{session.term}・
              {examLabel(session)}・第 {session.round} 輪
              {session.cursor}/{session.queue.length}
            </small>
          </button>
        )}
        <p className="exam-label">版本</p>
        <div className="exam-chips" role="group" aria-label="選版本">
          {PUBLISHERS.map((p) => (
            <button key={p.id} type="button" className={`exam-chip${publisher === p.id ? ' on' : ''}`}
              aria-pressed={publisher === p.id} onClick={() => setPublisher(p.id)}>{p.name}</button>
          ))}
        </div>
        <p className="exam-label">年級／學期</p>
        <div className="exam-chips" role="group" aria-label="選年級學期">
          {[1, 2, 3, 4, 5, 6].map((g) => (['上', '下'] as Term[]).map((t) => (
            <button key={`${g}${t}`} type="button"
              className={`exam-chip${grade === g && term === t ? ' on' : ''}`}
              aria-pressed={grade === g && term === t}
              onClick={() => {
                setGrade(g); setTerm(t);
                if (exam !== 'custom' && !defaultRange(g, t, exam)) setExam('final');
              }}>
              {GRADE_NAMES[g - 1]}年級{t}
            </button>
          )))}
        </div>
        <p className="exam-label">考試範圍{grade === 1 && term === '上' ? '（一年級沒有期中考）' : ''}</p>
        <div className="exam-chips" role="group" aria-label="選考試範圍">
          {(['midterm', 'final'] as ExamKind[]).map((e) => {
            const r = effectiveRange(settings, publisher, grade, term, e);
            if (!r) return null;
            return (
              <button key={e} type="button" className={`exam-chip${exam === e ? ' on' : ''}`}
                aria-pressed={exam === e} data-testid={`exam-kind-${e}`} onClick={() => setExam(e)}>
                {e === 'midterm' ? '期中' : '期末'}（第{r.from}–{r.to}課）
              </button>
            );
          })}
          <button type="button" className={`exam-chip${exam === 'custom' ? ' on' : ''}`}
            aria-pressed={exam === 'custom'} data-testid="exam-kind-custom"
            onClick={() => setExam('custom')}>
            家長客製化／自己挑課
          </button>
        </div>
        {exam === 'custom' && (
          <div data-testid="exam-custom-picker">
            <p className="exam-label">挑要考的課（可跨單元、不用連續）</p>
            <div className="exam-custom-actions">
              <button type="button" data-testid="exam-custom-all"
                onClick={() => setPicked(lessons.filter((l) => l.ready).map((l) => l.lesson))}>
                全選
              </button>
              <button type="button" data-testid="exam-custom-clear" onClick={() => setPicked([])}>
                清除
              </button>
              <span data-testid="exam-custom-summary" role="status">
                已勾 {picked.length} 課・預估 {scope?.chars.length ?? 0} 題
              </span>
            </div>
            <div className="exam-lesson-grid" role="group" aria-label="勾選課次">
              {lessons.map((l) => {
                const on = picked.includes(l.lesson);
                return (
                  <button key={l.lesson} type="button" disabled={!l.ready}
                    className={`exam-lesson-btn${on ? ' on' : ''}`}
                    aria-pressed={on} data-testid={`exam-lesson-${l.lesson}`}
                    onClick={() => setPicked(on
                      ? picked.filter((n) => n !== l.lesson)
                      : [...picked, l.lesson])}>
                    <b>{lessonLabel(l.lesson)}</b>
                    <span>{l.title}</span>
                    <small>{l.ready ? `${l.charCount} 字` : '資料準備中'}</small>
                  </button>
                );
              })}
            </div>
            {picked.length === 0 && (
              <p className="exam-preparing" data-testid="exam-custom-hint" role="status">
                請至少勾 1 課才能開始。
              </p>
            )}
          </div>
        )}
        {scope?.preparing ? (
          <p className="exam-preparing" data-testid="exam-preparing" role="status">
            這個範圍資料準備中，還不能開始。換個版本或年級試試。
          </p>
        ) : (
          <>
            <div className="exam-row"><span>要寫的字（重複的字只算一次）</span><b data-testid="exam-char-count">{scope?.chars.length ?? 0} 字</b></div>
            <button type="button" className="exam-big" data-testid="exam-start"
              disabled={!scope || scope.chars.length === 0} onClick={() => void start(false)}>
              開始寫<small>你念我寫・全部白紙，寫到全部過關</small>
            </button>
          </>
        )}
        <p className="exam-note">期中／期末範圍可在家長頁調整起訖課次，也可以自己挑課。80 分以上噴彩帶、60–79 分算過、60 分以下下一輪重寫。</p>
      </section>
    </main>
  );
}

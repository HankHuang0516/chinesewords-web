import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { CharData, LessonIndex } from '../data/types';
import { loadLesson } from '../data/load';
import { Art } from '../art/Art';
import { artMediaUrl } from '../media/shared-media';
import { savedGrade, savedPublisher } from '../settings/book-choice';
import { GRADE_NAMES } from './ClayEntry';
import { DictationRecall } from './DictationRecall';
import {
  applyScore, bookLessons, collectCustomScope, collectScope, createSession, customKey,
  defaultRange, drawChars, effectiveDrawCount, effectiveRange, fitRange, lessonLabel, lessonsLabel,
  loadExamSettings, nextRound, normalizeDrawCountInput,
  pickableLessons, rangeKey, rangeLabel, roundSummary, examSettingsStorageKey, readExamSettingsSnapshot, updateExamSettings,
  type ExamKind, type ExamMode, type ExamSession, type ExamSettings, type Term,
} from '../exam-review/review';
import './exam-review.css';
import { passThreshold } from '../exam-review/review';
import {
  advanceTrace, applyTraceFinish, clampTraceReps, resumableTraceProgress, traceScopeKey, traceStageOnStart,
  TRACE_REPS_MAX, TRACE_REPS_MIN, type TraceProgress,
} from '../exam-review/review';
import { CharStroke } from './CharFlow';
import { stopSaying } from '../speech/say';

// 看板 #952：期中／期末考總複習。入口在首頁年級列下方整寬橫幅（Hank 回 A 定案）。
const PUBLISHERS = [
  { id: 'kangxuan', name: '康軒版' },
  { id: 'nani', name: '南一版' },
  { id: 'hanlin', name: '翰林版' },
] as const;

type Phase = 'select' | 'trace' | 'writing' | 'round-end' | 'report';
// 看板卡 1532：低分檢視字格的直式注音（字右邊直排、聲調在注音右邊照課本，輕聲在上方）。
export function VerticalZhuyin({ zhuyin }: { zhuyin?: string }) {
  if (!zhuyin) return null;
  const tone = [...zhuyin].find((c) => 'ˊˇˋ˙'.includes(c)) ?? '';
  const symbols = [...zhuyin].filter((c) => !'ˊˇˋ˙'.includes(c));
  return (
    <span className="exam-zhuyin-vertical" role="img" aria-label={`注音 ${zhuyin}`} data-zhuyin={zhuyin}>
      {tone === '˙' && <span className="exam-zhuyin-tone-light" aria-hidden>˙</span>}
      {symbols.map((c, i) => <span key={i} aria-hidden>{c}</span>)}
      {tone && tone !== '˙' && <span className="exam-zhuyin-tone" aria-hidden>{tone}</span>}
    </span>
  );
}


/** 首頁「期中／期末總複習」那塊黏土木牌：標題和主要按鈕共用同一張圖。
 *  要在畫面畫的時候才算：正式版的圖網址表載好之後才查得到，放在模組最外層會讓整個 App 開不起來。 */
const plankSkin = () => ({
  '--exam-banner-skin': `url(${artMediaUrl('art/ui/stage-skins/stroke-title.webp')})`,
  '--exam-banner-play': `url(${artMediaUrl('art/ui/home-skins/play.webp')})`,
} as CSSProperties);
const publisherName = (id: string) => PUBLISHERS.find((p) => p.id === id)?.name ?? '';
const examLabel = (s: ExamSession) => (s.exam === 'custom'
  ? `家長客製化（${lessonsLabel(s.lessons ?? [])}）`
  : s.exam === 'midterm' ? '期中' : '期末');

function useExamSettingsEditor() {
  const [settings, setSettings] = useState<ExamSettings>(loadExamSettings);
  const [settingsError, setSettingsError] = useState(false);
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key !== null && event.key !== examSettingsStorageKey()) return;
      const latest = readExamSettingsSnapshot();
      if (latest) { setSettings(latest); setSettingsError(false); }
      else setSettingsError(true);
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  const update = (edit: (latest: ExamSettings) => ExamSettings) => {
    const next = updateExamSettings(edit);
    if (next) { setSettings(next); setSettingsError(false); }
    else setSettingsError(true);
  };
  return { settings, settingsError, update };
}

/** 年級學期鈕：這個版本沒有的那一冊寫「這版還沒有」（跟首頁年級鈕一樣），照樣按得下去。 */
function GradeTermChips({ index, publisher, grade, term, disabled, onPick }: {
  index: LessonIndex; publisher: string; grade: number; term: Term; disabled?: boolean;
  onPick: (grade: number, term: Term) => void;
}) {
  return (
    <div className="exam-chips exam-chips-grade" role="group" aria-label="選年級學期">
      {[1, 2, 3, 4, 5, 6].map((g) => (['上', '下'] as Term[]).map((t) => {
        const on = grade === g && term === t;
        const missing = !bookLessons(index, publisher, g, t).some((l) => l.ready && l.file);
        return (
          <button key={`${g}${t}`} type="button"
            className={`exam-chip${on ? ' on' : ''}${missing ? ' exam-chip-missing' : ''}`}
            aria-pressed={on} disabled={disabled} onClick={() => onPick(g, t)}>
            {GRADE_NAMES[g - 1]}年級{t}{missing && <> <small>這版還沒有</small></>}
          </button>
        );
      }))}
    </div>
  );
}

export function ExamRangeSettings({ index }: { index: LessonIndex }) {
  const { settings, settingsError, update } = useExamSettingsEditor();
  const [publisher, setPublisher] = useState<string>(savedPublisher);
  const [grade, setGrade] = useState(() => savedGrade() ?? 1);
  const [term, setTerm] = useState<Term>('上');
  const book = bookLessons(index, publisher, grade, term).filter((l) => l.ready && l.file);
  const row = (exam: ExamKind, label: string) => {
    const wanted = effectiveRange(settings, publisher, grade, term, exam);
    if (!wanted) return (
      <div className="exam-set-row" key={exam}><span>{label}</span><span>沒有期中考</span></div>
    );
    const range = fitRange(index, publisher, grade, term, wanted);
    if (!range) return (
      <div className="exam-set-row" key={exam} data-testid={`exam-range-${exam}`}>
        <span>{label}</span><span data-testid={`exam-count-${exam}`}>這版還沒有</span>
      </div>
    );
    const scope = collectScope(index, publisher, grade, term, range);
    const first = book[0].lesson;
    const last = book[book.length - 1].lesson;
    const shiftRange = (endpoint: 'from' | 'to', delta: number) => update((latest) => {
      const wanted = effectiveRange(latest, publisher, grade, term, exam);
      const current = wanted && fitRange(index, publisher, grade, term, wanted);
      if (!current) return latest;
      const next = endpoint === 'from'
        ? { ...current, from: Math.max(first, Math.min(current.to, current.from + delta)) }
        : { ...current, to: Math.max(current.from, Math.min(last, current.to + delta)) };
      return { ...latest, ranges: { ...latest.ranges, [rangeKey(publisher, grade, term, exam)]: next } };
    });
    const stepper = (name: string, value: number, min: number, max: number, set: (n: number) => void) => (
      <span className="exam-stepper">
        <span>{name === '起始課' ? '從' : '到'}</span>
        <button type="button" aria-label={`${label}${name}減一`} disabled={value <= min} onClick={() => set(-1)}>−</button>
        <b>{lessonLabel(value)}</b>
        <button type="button" aria-label={`${label}${name}加一`} disabled={value >= max} onClick={() => set(1)}>＋</button>
      </span>
    );
    return (
      <div className="exam-set-row" key={exam} data-testid={`exam-range-${exam}`}>
        <span>{label}</span>
        <span data-testid={`exam-count-${exam}`}>{scope.chars.length} 字</span>
        <span className="exam-steppers">
          {stepper('起始課', range.from, first, range.to, (delta) => shiftRange('from', delta))}
          {stepper('結束課', range.to, range.from, last, (delta) => shiftRange('to', delta))}
        </span>
      </div>
    );
  };
  return (
    <section className="exam-settings" data-testid="exam-settings" aria-label="考試範圍設定">
      <h2>期中／期末考試範圍</h2>
      {settingsError && <p role="status">設定暫時無法儲存或讀取，原有設定未變更。</p>}
      <div className="exam-chips exam-chips-version" role="group" aria-label="選版本">
        {PUBLISHERS.map((p) => (
          <button key={p.id} type="button" className={`exam-chip${publisher === p.id ? ' on' : ''}`}
            aria-pressed={publisher === p.id} onClick={() => setPublisher(p.id)}>{p.name}</button>
        ))}
      </div>
      <GradeTermChips index={index} publisher={publisher} grade={grade} term={term}
        onPick={(g, t) => { setGrade(g); setTerm(t); }} />
      {row('midterm', '期中範圍')}
      {row('final', '期末範圍')}
      <label className="exam-check">
        <input type="checkbox" data-testid="exam-grade6-lesson9"
          aria-label="六年級下學期第九課納入期末考"
          checked={settings.grade6Lesson9}
          onChange={(e) => { const checked = e.target.checked; update((latest) => ({ ...latest, grade6Lesson9: checked })); }} />
        六下期末也考第九課
      </label>
      <p className="exam-note">
        {'一年級上學期沒有期中考，期末考整冊。其他學期先設成期中考第1–6課、期末考第7–12課，六年級下學期是第1–5課、第6–8課。學校範圍不一樣就在上面改，改了會自動存起來。'}
      </p>
    </section>
  );
}

export function ExamReview({ index, onBack, readSession, saveSession }: {
  index: LessonIndex; onBack: () => void;
  readSession: () => ExamSession | null;
  saveSession: (expected: ExamSession | null, next: ExamSession | null) => boolean;
}) {
  const { settings, settingsError, update } = useExamSettingsEditor();
  const [publisher, setPublisher] = useState<string>(savedPublisher);
  const [grade, setGrade] = useState(() => savedGrade() ?? 1);
  const [term, setTerm] = useState<Term>('上');
  const [exam, setExam] = useState<ExamMode>('final');
  const selectScrollY = useRef(0);
  const [phase, setPhase] = useState<Phase>('select');
  const [trace, setTrace] = useState<TraceProgress | null>(null);
  // 看板卡 1532：低分檢視「描寫這些字」的描寫（與先描寫 traceStage 分開，不存檔、不計分）。
  const [roundTrace, setRoundTrace] = useState(false);
  const roundTraceRef = useRef(false);
  const [session, setSession] = useState<ExamSession | null>(readSession);
  const [charData, setCharData] = useState<Record<string, CharData>>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  // A start/resume is a single operation even before React paints disabled
  // buttons. Leaving the selection invalidates its pending async result.
  const pendingStart = useRef<symbol | null>(null);
  const cancelStart = () => {
    pendingStart.current = null;
    setLoading(false);
  };

  /** 這一冊真的有的課次；這一段沒有課就是 null。 */
  const actualRange = (kind: ExamKind) => {
    const wanted = effectiveRange(settings, publisher, grade, term, kind);
    return wanted && fitRange(index, publisher, grade, term, wanted);
  };
  const range = exam === 'custom' ? null : actualRange(exam);
  const lessons = useMemo(
    () => pickableLessons(index, publisher, grade, term),
    [index, publisher, grade, term],
  );
  const picked = useMemo(
    () => (settings.customLessons?.[customKey(publisher, grade, term)] ?? [])
      .filter((n) => lessons.some((l) => l.lesson === n && l.ready)),
    [settings, publisher, grade, term, lessons],
  );
  const setPicked = (edit: number[] | ((current: number[]) => number[])) => {
    if (pendingStart.current !== null) return;
    update((latest) => {
      const key = customKey(publisher, grade, term);
      const current = latest.customLessons?.[key] ?? [];
      const next = typeof edit === 'function' ? edit(current) : edit;
      const sorted = [...new Set(next)].sort((a, b) => a - b);
      return { ...latest, customLessons: { ...(latest.customLessons ?? {}), [key]: sorted } };
    });
  };
  const excluded = useMemo(
    () => new Set(settings.customExcludedChars?.[customKey(publisher, grade, term)] ?? []),
    [settings, publisher, grade, term],
  );
  const setExcluded = (edit: (current: Set<string>) => Set<string>) => {
    if (pendingStart.current !== null) return;
    update((latest) => {
      const key = customKey(publisher, grade, term);
      const current = new Set(latest.customExcludedChars?.[key] ?? []);
      return { ...latest, customExcludedChars: { ...(latest.customExcludedChars ?? {}), [key]: [...edit(current)] } };
    });
  };
  // 看板卡 1540 抽考字數：用戶自己填、預設 30、記住上次填的值。
  const [drawInput, setDrawInput] = useState<string | null>(null);
  const drawValue = drawInput ?? String(normalizeDrawCountInput(settings.drawCount));
  const setDrawCount = (raw: string) => {
    if (pendingStart.current !== null) return;
    setDrawInput(raw);
    if (raw.trim() !== '' && Number.isFinite(Number(raw)) && Number(raw) > 0) {
      const value = normalizeDrawCountInput(raw);
      update((latest) => ({ ...latest, drawCount: value }));
    }
  };
  const settleDrawCount = () => {
    // 空白／0／負數／非數字改回預設 30；超過總字數由 effectiveDrawCount 收斂顯示。
    const value = normalizeDrawCountInput(drawValue);
    setDrawInput(String(value));
    update((latest) => ({ ...latest, drawCount: value }));
  };
  const setZhuyinHint = (on: boolean) => {
    if (pendingStart.current !== null) return;
    update((latest) => ({ ...latest, zhuyinHint: on }));
  };
  const rawScope = useMemo(
    () => (exam === 'custom'
      ? collectCustomScope(index, publisher, grade, term, picked)
      : range ? collectScope(index, publisher, grade, term, range) : null),
    [index, publisher, grade, term, exam, picked, range?.from, range?.to], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // #999 挑要寫的字：家長取消打勾的字不考（只影響客製化）。
  const scope = useMemo(() => {
    if (!rawScope || exam !== 'custom' || excluded.size === 0) return rawScope;
    const chars = rawScope.chars.filter((c) => !excluded.has(c.char));
    return { ...rawScope, chars, preparing: rawScope.preparing };
  }, [rawScope, exam, excluded]);
  const pickedLessonChars = useMemo(() => {
    const seen = new Set<string>();
    return bookLessons(index, publisher, grade, term)
      .filter((l) => picked.includes(l.lesson) && l.ready && l.file)
      .map((l) => ({
        lesson: l.lesson, title: l.title,
        chars: [...l.chars].filter((c) => !seen.has(c) && (seen.add(c), true)),
      }))
      .filter((l) => l.chars.length > 0);
  }, [index, publisher, grade, term, picked]);

  const [changedElsewhere, setChangedElsewhere] = useState(false);
  const [traceSaveError, setTraceSaveError] = useState(false);
  const traceRetry = useRef<(() => void) | null>(null);
  const save = (s: ExamSession | null) => {
    if (saveSession(session, s)) { setChangedElsewhere(false); return true; }
    written.current = null;
    setSession(readSession());
    setPhase('select');
    setChangedElsewhere(true);
    return false;
  };
  const persist = (s: ExamSession | null) => {
    if (!save(s)) return false;
    setSession(s);
    return true;
  };
  // 描寫轉場存失敗要停留原畫面提示，不跳回選範圍（看板卡 1443 Dot 最後一項）。
  const persistStay = (s: ExamSession) => {
    if (!saveSession(session, s)) return false;
    setChangedElsewhere(false);
    setSession(s);
    return true;
  };

  // 交卷當下就把分數存好（重新整理不會重寫），畫面先留在這一題給孩子看結果，按「下一個字」才換題。
  const written = useRef<ExamSession | null>(null);

  const loadChars = async (s: ExamSession) => {
    const lessonIds = [...new Set(Object.values(s.records).map((r) => r.lessonId))];
    const lessons = await Promise.all(lessonIds.map((id) => loadLesson(id).catch(() => null)));
    const map: Record<string, CharData> = {};
    for (const lesson of lessons) {
      if (!lesson) continue;
      for (const c of lesson.chars) if (s.records[c.char]?.lessonId === lesson.id) map[c.char] = c;
    }
    return map;
  };

  const start = async (resume: boolean) => {
    if (pendingStart.current !== null) return;
    let s = resume ? session : null;
    // 看板卡 1540：新的一場才重抽；抽出的同一批字描寫與考試共用。
    // 看板卡 1567：先描寫進行中返回再開始，同設定沿用保存字單接著描、不重抽。
    const seed = Date.now();
    const resumable = !resume && scope
      ? resumableTraceProgress(settings, traceScopeKey(publisher, grade, term, exam), scope.chars.map((c) => c.char), drawValue)
      : null;
    const drawn = scope
      ? (resumable
        ? resumable.chars.map((ch) => scope.chars.find((c) => c.char === ch)!).filter(Boolean)
        : drawChars(scope.chars, drawValue, seed))
      : [];
    if (!s || s.finished) {
      if (!scope || scope.preparing || scope.chars.length === 0) return;
      if (exam === 'custom') {
        if (picked.length === 0) return;
        s = createSession(publisher, grade, term, 'custom',
          { from: Math.min(...picked), to: Math.max(...picked) }, drawn,
          seed, picked, Boolean(settings.zhuyinHint));
      } else {
        if (!range) return;
        s = createSession(publisher, grade, term, exam, range, drawn, seed, undefined, Boolean(settings.zhuyinHint));
      }
    }
    const token = Symbol('exam-start');
    pendingStart.current = token;
    selectScrollY.current = window.scrollY;
    setLoadError(false);
    setLoading(true);
    try {
      const map = await loadChars(s);
      if (pendingStart.current !== token) return;
      // A missing lesson or character must not create an unanswerable
      // writing screen or replace the last saved session.
      if (!Object.values(s.records).every((record) => map[record.char])) {
        setLoadError(true);
        return;
      }
      setCharData(map);
      // 看板卡 1443：先描寫開著且不是續寫舊進度時，先描完全部字才進原總複習。
      const writingStarted = s.round > 1 || s.cursor > 0 || Object.values(s.records).some((r) => r.done || r.first !== null);
      const traceChars = resume ? Object.keys(s.records) : drawn.map((c) => c.char);
      const stage = traceStageOnStart(settings, resume ? s.traceStage : null, traceScopeKey(s.publisher, s.grade, s.term, s.exam), traceChars, resume && writingStarted);
      if ((settings.traceFirst || s.traceStage) && JSON.stringify(s.traceStage ?? null) !== JSON.stringify(stage)) { if (!persist({ ...s, traceStage: stage })) return; } else if (!persist(s)) return;
      if (stage.phase === 'tracing') {
        setTrace(stage);
        update((latest) => ({ ...latest, traceProgress: stage }));
        window.history.pushState({ examReview: 'trace' }, '');
        setPhase('trace');
        return;
      }
      // 看板 #979：開始寫加一筆瀏覽紀錄，返回先回選範圍（保留選擇），
      // 再返回才回上一層，不跳級回首頁。
      window.history.pushState({ examReview: 'writing' }, '');
      setPhase(s.cursor >= s.queue.length ? 'round-end' : 'writing');
    } catch {
      if (pendingStart.current === token) setLoadError(true);
    } finally {
      if (pendingStart.current === token) cancelStart();
    }
  };

  useEffect(() => {
    let restoreFrame = 0;
    const onPop = () => {
      cancelStart();
      cancelAnimationFrame(restoreFrame);
      if (location.hash !== '#/exam-review') return;
      // 看板卡 1532：描寫這些字中途返回，回到同一輪低分檢視，不回選範圍。
      if (roundTraceRef.current) {
        roundTraceRef.current = false;
        setRoundTrace(false);
        setTrace(null);
        setPhase('round-end');
        return;
      }
      // 看完結果沒按「下一個字」就返回：續寫使用已儲存的下一字進度。
      if (written.current) { setSession(written.current); written.current = null; }
      setPhase('select');
      // #986 返回選範圍：勾選保留（settings 已保存），捲動位置還原。
      restoreFrame = requestAnimationFrame(() => {
        if (location.hash === '#/exam-review') window.scrollTo(0, selectScrollY.current);
      });
    };
    window.addEventListener('popstate', onPop);
    return () => {
      pendingStart.current = null;
      cancelAnimationFrame(restoreFrame);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  useEffect(() => {
    // 佇列已寫完卻還在 writing（例如舊存檔）→ 直接結算，不卡載入中。
    if (phase === 'writing' && session && session.cursor >= session.queue.length) {
      setPhase('round-end');
    }
  }, [phase, session]);

  useEffect(() => { setLoadError(false); }, [scope]);

  // 每一題都從最上面開始，看得到「第幾個字」，知道換題了
  useEffect(() => {
    if (phase === 'writing') window.scrollTo(0, 0);
  }, [phase, session?.round, session?.cursor, loading]);

  const header = (title: string) => (
    <header className="topbar">
      <button type="button" className="round-btn" data-ui="icon-btn" aria-label="回首頁"
        data-testid="btn-exam-back" onClick={() => { cancelStart(); onBack(); }}>
        <Art id="ui/stage-skins/back" alt="左箭頭" decorative />
      </button>
      <h1 className="map-title">{title}</h1>
      <span className="topbar-spacer" aria-hidden />
    </header>
  );

  if (phase === 'trace' && trace) {
    const char = trace.chars[trace.index];
    const data = char ? charData[char] : undefined;
    const totalReps = trace.chars.length * trace.reps;
    const doneReps = trace.index * trace.reps + trace.rep;
    return (
      <main className="screen flow-screen flow-stroke clay-stroke exam-screen" style={plankSkin()}>
        <header className="topbar">
          <button type="button" className="round-btn" data-ui="icon-btn" aria-label="回選範圍"
            data-testid="btn-exam-trace-back" onClick={() => { stopSaying(); window.history.back(); }}>
            <Art id="ui/stage-skins/back" alt="左箭頭" decorative />
          </button>
          <h1 className="map-title">{roundTrace ? '描寫這些字' : '先描寫'}</h1>
          <span className="topbar-spacer" aria-hidden />
        </header>
        <p className="exam-progress" data-testid="exam-trace-progress" role="status">
          <b>{roundTrace ? '描寫這些字' : '先描寫'}・第 {trace.index + 1}／共 {trace.chars.length} 個字<span className="exam-progress-sep">・</span>第 {trace.rep + 1}／{trace.reps} 遍</b>
          <span>{roundTrace ? '描完回低分檢視，描寫不計分' : '描完全部字就開始總複習，描寫不計分'}</span>
        </p>
        {traceSaveError && (
          <p role="alert">進度暫時存不起來，先停在這裡，不要關掉。{' '}
            <button type="button" onClick={() => traceRetry.current?.()}>再試一次</button>
          </p>
        )}
        <div className="exam-trace-bar" aria-hidden>
          <span style={{ width: `${totalReps ? (doneReps / totalReps) * 100 : 0}%` }} />
        </div>
        {data ? (
          <CharStroke key={`${trace.index}-${trace.rep}-${char}`} data={data} guideKey={`exam-trace:${char}`} guideSeen onGuideSeen={() => undefined} alreadyWritten={false} clay traceOnly voiceScope={session?.records[char]?.lessonId} onWritingDone={() => {
            const attempt = () => {
              const next = advanceTrace(trace);
              // 看板卡 1532：描寫這些字不碰 traceStage 存檔，描完回同一輪低分檢視。
              if (roundTrace) {
                if (next) setTrace(next);
                else {
                  roundTraceRef.current = false;
                  setRoundTrace(false);
                  setTrace(null);
                  setPhase('round-end');
                }
                return;
              }
              const stage = session?.traceStage
                ? { ...session.traceStage, ...(next ?? {}), phase: next ? 'tracing' as const : 'writing' as const } : null;
              const ok = applyTraceFinish(
                () => !session || !stage || persistStay({ ...session, traceStage: stage }),
                () => {
                  setTraceSaveError(false); traceRetry.current = null;
                  if (next) { setTrace(next); update((latest) => ({ ...latest, traceProgress: next })); }
                  else {
                    setTrace(null);
                    update((latest) => ({ ...latest, traceProgress: null }));
                    setPhase(session && session.cursor >= session.queue.length ? 'round-end' : 'writing');
                  }
                });
              if (!ok) { traceRetry.current = attempt; setTraceSaveError(true); }
            };
            attempt();
          }} />
        ) : (
          <p role="status">載入中…</p>
        )}
      </main>
    );
  }

  if (phase === 'writing' && session) {
    const char = session.queue[session.cursor];
    const data = char ? charData[char] : undefined;
    const doneCount = Object.values(session.records).filter((r) => r.done).length;
    const total = Object.keys(session.records).length;
    return (
      <div className={`exam-wrap${session.zhuyinHint ? ' has-zhuyin-hint' : ''}`}>
        <p className="exam-progress" data-testid="exam-progress" role="status">
          <b>第 {session.round} 輪・第 {Math.min(session.cursor + 1, session.queue.length)} 個字，共 {session.queue.length} 個</b>
          <span>{GRADE_NAMES[session.grade - 1]}年級{session.term}・{examLabel(session)}・全部 {total} 個字寫好了 {doneCount} 個</span>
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
            forExam
            voiceScope={session.records[char]?.lessonId}
            examRound={session.round}
            examCursor={session.cursor}
            zhuyinHint={session.zhuyinHint ? data.zhuyin : undefined}
            nextLabel={session.cursor + 1 >= session.queue.length ? '看結果' : '下一個字'}
            onResult={(score) => {
              const scored0 = applyScore(session, char, score);
              const scored = scored0.traceStage ? { ...scored0, traceStage: { ...scored0.traceStage, phase: 'submitted' as const } } : scored0;
              if (save(scored)) written.current = scored;
            }}
            onNext={() => {
              const s = written.current ?? session;
              written.current = null;
              setSession(s);
              // 最後一個字：cursor 已到 queue.length，一起轉結算，不留在 writing 顯示「載入中…」（看板 #952）
              if (s.cursor >= s.queue.length) setPhase('round-end');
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
      <main className="screen exam-screen" style={plankSkin()}>
        {header(finished ? '全部寫完了！' : `第 ${summary.round} 輪完成！`)}
        <section className="exam-card center" data-testid="exam-round-end">
          <p className="exam-score">{summary.average}</p>
          <p>平均分數（每個字取最高分）</p>
          <div className="exam-row"><span>高分過（80 分以上噴彩帶）</span><b>{summary.confetti} 字</b></div>
          <div className="exam-row"><span>算過（{passThreshold(summary.round)}–79 分）</span><b>{summary.pass} 字</b></div>
          <div className="exam-row"><span>下一輪重寫（不到 {passThreshold(summary.round)} 分）</span><b>{summary.rewrite.length} 字</b></div>
          {!finished && (
            <p className="exam-note">第 {summary.round + 1} 輪 {passThreshold(summary.round + 1)} 分以上就過。</p>
          )}
          {summary.rewrite.length > 0 && (
            <div className="exam-chips center">
              {summary.rewrite.map((c) => (
                <span key={c} className="exam-chip exam-rewrite-chip" data-testid="exam-rewrite-chip">
                  <span className="exam-rewrite-char">{c}</span>
                  <VerticalZhuyin zhuyin={charData[c]?.zhuyin} />
                  <span>{session.records[c].best ?? 0} 分</span>
                </span>
              ))}
            </div>
          )}
          {finished ? (
            <button type="button" className="exam-big" data-testid="exam-to-report"
              onClick={() => { if (persist({ ...session, finished: true })) setPhase('report'); }}>
              看成績單
            </button>
          ) : (
            <>
            <button type="button" className="exam-big exam-trace-review" data-testid="exam-trace-review"
              onClick={() => {
                roundTraceRef.current = true;
                setRoundTrace(true);
                setTrace({ scopeKey: 'round-review', chars: [...summary.rewrite], reps: 1, index: 0, rep: 0 });
                window.history.pushState({ examReview: 'round-trace' }, '');
                setPhase('trace');
              }}>
              描寫這些字
              <small>沒過的 {summary.rewrite.length} 個字各描寫一次，描完回來這裡</small>
            </button>
            <button type="button" className="exam-big" data-testid="exam-next-round"
              onClick={() => { const s = nextRound(session); if (persist(s)) setPhase('writing'); }}>
              開始第 {summary.round + 1} 輪
              <small>只重寫這 {summary.rewrite.length} 個字，寫完才算完成</small>
            </button>
            </>
          )}
        </section>
      </main>
    );
  }

  if (phase === 'report' && session) {
    const recs = Object.values(session.records);
    return (
      <main className="screen exam-screen" style={plankSkin()}>
        {header('總複習成績單')}
        <section className="exam-card" data-testid="exam-report">
          <p className="exam-note">
            {GRADE_NAMES[session.grade - 1]}年級{session.term}學期・
            {session.exam === 'custom'
              ? examLabel(session)
              : `${examLabel(session)}（${rangeLabel(fitRange(index, session.publisher, session.grade, session.term, session.range) ?? session.range)}）`}・
            共 {recs.length} 字・{session.round} 輪
          </p>
          <div className="exam-row"><span>一次過</span><b>{recs.filter((r) => r.done && r.rewrites === 0).length} 字</b></div>
          <div className="exam-row"><span>重寫後過</span><b>{recs.filter((r) => r.done && r.rewrites > 0).length} 字</b></div>
          <div className="exam-row"><span>高分（80 分以上）</span><b>{recs.filter((r) => (r.best ?? 0) >= 80).length} 字</b></div>
          <p className="exam-note">及格線每一輪降 5 分：第 1 輪 60 分{session.round > 1 ? `、第 ${session.round} 輪 ${passThreshold(session.round)} 分` : ''}以上算過。</p>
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
    <main className="screen exam-screen" style={plankSkin()}>
      {header('總複習・選範圍')}
      <section className="exam-card" data-testid="exam-select">
        {settingsError && <p role="status">設定暫時無法儲存或讀取，原有設定未變更。</p>}
        {changedElsewhere && <p role="status">學習進度已更新或暫時無法讀取，請選擇目前的進度。</p>}
        {resumable && (
          <button type="button" className="exam-big" data-testid="exam-resume" disabled={loading} onClick={() => void start(true)}>
            繼續上次進度
            <small>
              {GRADE_NAMES[session.grade - 1]}年級{session.term}・
              {examLabel(session)}・第 {session.round} 輪・寫到 {session.cursor}/{session.queue.length}
            </small>
          </button>
        )}
        <p className="exam-label">版本</p>
        <div className="exam-chips exam-chips-version" role="group" aria-label="選版本">
          {PUBLISHERS.map((p) => (
            <button key={p.id} type="button" className={`exam-chip${publisher === p.id ? ' on' : ''}`}
              aria-pressed={publisher === p.id} disabled={loading} onClick={() => { if (pendingStart.current === null) setPublisher(p.id); }}>{p.name}</button>
          ))}
        </div>
        <p className="exam-label">年級／學期</p>
        <GradeTermChips index={index} publisher={publisher} grade={grade} term={term} disabled={loading}
          onPick={(g, t) => {
            if (pendingStart.current !== null) return;
            setGrade(g); setTerm(t);
            if (exam !== 'custom' && !defaultRange(g, t, exam)) setExam('final');
          }} />
        <p className="exam-label">考試範圍{grade === 1 && term === '上' ? '（一上沒有期中考）' : ''}</p>
        <div className="exam-chips" role="group" aria-label="選考試範圍">
          {(['midterm', 'final'] as ExamKind[]).map((e) => {
            if (!defaultRange(grade, term, e)) return null;
            const r = actualRange(e);
            return (
              <button key={e} type="button" className={`exam-chip${exam === e ? ' on' : ''}`}
                aria-pressed={exam === e} disabled={loading} data-testid={`exam-kind-${e}`} onClick={() => { if (pendingStart.current === null) setExam(e); }}>
                {e === 'midterm' ? '期中' : '期末'}{r && `（${rangeLabel(r)}）`}
              </button>
            );
          })}
          <button type="button" className={`exam-chip${exam === 'custom' ? ' on' : ''}`}
            aria-pressed={exam === 'custom'} disabled={loading} data-testid="exam-kind-custom"
            onClick={() => { if (pendingStart.current === null) setExam('custom'); }}>
            家長客製化／自己挑課
          </button>
        </div>
        {exam === 'custom' && (
          <div data-testid="exam-custom-picker">
            <p className="exam-label">挑要考的課（可跨單元、不用連續）</p>
            <div className="exam-custom-actions">
              <button type="button" data-testid="exam-custom-all" disabled={loading}
                onClick={() => setPicked(lessons.filter((l) => l.ready).map((l) => l.lesson))}>
                全選
              </button>
              <button type="button" data-testid="exam-custom-clear" disabled={loading} onClick={() => setPicked([])}>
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
                  <button key={l.lesson} type="button" disabled={loading || !l.ready}
                    className={`exam-lesson-btn${on ? ' on' : ''}`}
                    aria-pressed={on} data-testid={`exam-lesson-${l.lesson}`}
                    onClick={() => setPicked((current) => on
                      ? current.filter((n) => n !== l.lesson)
                      : [...current, l.lesson])}>
                    <b>{lessonLabel(l.lesson)}</b>
                    <span>{l.title}</span>
                    <small>{l.ready ? `${l.charCount} 字` : '還沒有'}</small>
                  </button>
                );
              })}
            </div>
            {picked.length === 0 && (
              <p className="exam-preparing" data-testid="exam-custom-hint" role="status">
                請至少勾 1 課才能開始。
              </p>
            )}
            {picked.length > 0 && (
              <>
                <div className="exam-hint-toggle">
                  <div>
                    <b>注音提示</b>
                    <small>寫字時，白紙上方顯示注音（預設關）</small>
                  </div>
                  <button type="button" role="switch" className={`exam-switch${settings.zhuyinHint ? ' on' : ''}`}
                    aria-checked={Boolean(settings.zhuyinHint)} aria-label="注音提示" disabled={loading} data-testid="exam-zhuyin-hint"
                    onClick={() => setZhuyinHint(!settings.zhuyinHint)}>
                    <span className="exam-switch-knob" aria-hidden />
                  </button>
                </div>
                <p className="exam-label">挑要寫的字</p>
                <p className="exam-note exam-char-note" role="status" data-testid="exam-char-summary">
                  預設全部打勾，點一下取消就不考那個字（已取消 {[...excluded].filter((c) => (rawScope?.chars ?? []).some((x) => x.char === c)).length} 字・要考 {scope?.chars.length ?? 0} 字）
                </p>
                {pickedLessonChars.map((l) => (
                  <div key={l.lesson}>
                    <p className="exam-char-lesson">{lessonLabel(l.lesson)} {l.title}</p>
                    <div className="exam-char-grid" role="group" aria-label={`${lessonLabel(l.lesson)}挑字`}>
                      {l.chars.map((c) => {
                        const on = !excluded.has(c);
                        return (
                          <button key={c} type="button" aria-pressed={on} disabled={loading}
                            className={`exam-char-btn${on ? ' on' : ''}`}
                            data-testid={`exam-char-${c}`}
                            aria-label={`${c}${on ? '要考，點一下取消' : '已取消，點一下勾回來'}`}
                            onClick={() => setExcluded((current) => {
                              if (on) current.add(c); else current.delete(c);
                              return current;
                            })}>
                            {c}{on && <span className="exam-char-check" aria-hidden />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {(scope?.chars.length ?? 0) === 0 && (
                  <p className="exam-preparing" data-testid="exam-char-hint" role="status">
                    請至少勾 1 個字才能開始。
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {lessons.length === 0 || scope?.preparing || (exam !== 'custom' && !range) ? (
          <p className="exam-preparing" data-testid="exam-preparing" role="status">
            {publisherName(publisher)}還沒有{lessons.length === 0 ? `${GRADE_NAMES[grade - 1]}年級${term}學期` : '這個範圍'}，請換別版或別的年級。
          </p>
        ) : (
          <>
            <div className="exam-row"><span>要寫的字（重複只算一次）</span><b data-testid="exam-char-count">{scope?.chars.length ?? 0} 字</b></div>
            <div className="exam-draw-count" data-testid="exam-draw-option">
              <label htmlFor="exam-draw-count-input"><b>抽考字數</b><small>自己填要抽考幾個字（預設 30）</small></label>
              <span className="exam-draw-field">
                <input id="exam-draw-count-input" data-testid="exam-draw-count" type="text"
                  inputMode="numeric" pattern="[0-9]*" autoComplete="off"
                  aria-label="抽考字數" disabled={loading} value={drawValue}
                  onChange={(e) => setDrawCount(e.target.value)} onBlur={settleDrawCount} />
                <span>字</span>
              </span>
              <p className="exam-note" role="status" data-testid="exam-draw-summary">
                {(() => {
                  const total = scope?.chars.length ?? 0;
                  const drawnCount = effectiveDrawCount(drawValue, total);
                  return drawnCount >= total
                    ? `這個範圍共 ${total} 字，這次考全部 ${total} 字`
                    : `這個範圍共 ${total} 字，這次抽考 ${drawnCount} 字（不重複隨機抽）`;
                })()}
              </p>
            </div>
            {(() => {
              const reps = clampTraceReps(settings.traceReps);
              const chars = scope?.chars.map((c) => c.char) ?? [];
              // 看板卡 1567：抽考也沿用保存字單接著描，選範圍頁照實顯示接續/重頭。
              const key = traceScopeKey(publisher, grade, term, exam);
              const saved: TraceProgress | null = settings.traceProgress ?? null;
              const started = Boolean(saved && (saved.index > 0 || saved.rep > 0));
              const matches = Boolean(resumableTraceProgress(settings, key, chars, drawValue));
              const resumableTrace = Boolean(settings.traceFirst && matches && started);
              const staleTrace = Boolean(settings.traceFirst && saved && !matches && started);
              return (
                <div className="exam-trace-option" data-testid="exam-trace-option">
                  <div className="exam-hint-toggle exam-trace-toggle">
                    <div>
                      <b>先描寫再開始</b>
                      <small>每個字先描寫，描完才開始總複習（平常關著）</small>
                    </div>
                    <button type="button" role="switch" className={`exam-switch${settings.traceFirst ? ' on' : ''}`}
                      aria-checked={Boolean(settings.traceFirst)} aria-label="先描寫再開始" disabled={loading} data-testid="exam-trace-first"
                      onClick={() => { if (pendingStart.current === null) update((latest) => ({ ...latest, traceFirst: !latest.traceFirst })); }}>
                      <span className="exam-switch-knob" aria-hidden />
                    </button>
                  </div>
                  {(
                    <div className={`exam-trace-reps${settings.traceFirst ? '' : ' is-off'}`} aria-disabled={!settings.traceFirst}>
                      <span>每字先描寫</span>
                      <span className="exam-stepper">
                        <button type="button" aria-label="描寫遍數減一" data-testid="exam-trace-reps-minus"
                          disabled={loading || !settings.traceFirst || reps <= TRACE_REPS_MIN}
                          onClick={() => update((latest) => ({ ...latest, traceReps: clampTraceReps(clampTraceReps(latest.traceReps) - 1) }))}>−</button>
                        <b data-testid="exam-trace-reps">{reps}</b>
                        <button type="button" aria-label="描寫遍數加一" data-testid="exam-trace-reps-plus"
                          disabled={loading || !settings.traceFirst || reps >= TRACE_REPS_MAX}
                          onClick={() => update((latest) => ({ ...latest, traceReps: clampTraceReps(clampTraceReps(latest.traceReps) + 1) }))}>＋</button>
                      </span>
                      <span>遍</span>
                    </div>
                  )}
                  {resumableTrace && (
                    <p className="exam-note" data-testid="exam-trace-resume" role="status">
                      上次描到第 {(saved?.index ?? 0) + 1} 個字，按開始寫接著描。
                    </p>
                  )}
                  {staleTrace && (
                    <p className="exam-note" data-testid="exam-trace-restart" role="status">
                      範圍或遍數改了，先描寫會從頭開始。
                    </p>
                  )}
                </div>
              );
            })()}
            <button type="button" className="exam-big" data-testid="exam-start"
              disabled={loading || !scope || scope.chars.length === 0} onClick={() => void start(false)}>
              開始寫<small>聽聲音，在空白格寫出來</small>
            </button>
          </>
        )}
        {loading && <p className="exam-note" data-testid="exam-loading" role="status">教材載入中…</p>}
        {loadError && <p className="exam-preparing" data-testid="exam-load-error" role="status">這個範圍的教材還沒準備好，可先換別的範圍。</p>}
        <p className="exam-note">考試範圍可以在家長頁改，也可以自己挑課。80 分以上會噴彩帶，第 1 輪 60 分以上算過，沒過的字下一輪再寫一次，及格線每一輪降 5 分（第 2 輪 55 分以上就過）。</p>
      </section>
    </main>
  );
}

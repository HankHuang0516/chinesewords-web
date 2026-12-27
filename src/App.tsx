import { confirmSupporter, isLessonSupportLocked, isSupporter, totalQuizStars } from './support/lesson-access';
import { maybeFirstComplete, paySuccess } from './support/events';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lesson, LessonIndex } from './data/types';
import { loadIndex, loadLesson } from './data/load';
import {
  addSeconds,
  dictationPending,
  emptyProgress,
  readProgressSnapshot,
  type ProgressSnapshot,
  markGuideSeen,
  markLearned,
  markStoryRead,
  recordDictation,
  recordQuiz,
  recordWriting,
  saveProgress,
  type Progress,
} from './progress/progress';
import { trackForegroundTime } from './progress/foreground-time';
import { storageKey } from './support/qa-mode';
import {
  SettingsContext,
  loadSettings,
  SETTINGS_KEY,
  readSettingsSnapshot,
  updateSettingsPatch,
  setCurrentSettings,
  type Settings as SettingsType,
} from './settings/settings';
import { Home } from './screens/Home';
import { ClayLoading, LockedGrade } from './screens/ClayEntry';
import { LessonMap, nextStationAfter, quizUnlocked, storyUnlocked, type Station } from './screens/LessonMap';
import { CharFlow, type FlowStep } from './screens/CharFlow';
import { Quiz, clearQuizReturn } from './screens/Quiz';
import { QuizBank, clearQuizBankReturn } from './screens/QuizBank';
import { Storybook } from './screens/Storybook';
import { ParentRecords } from './screens/ParentRecords';
import { Settings } from './screens/Settings';
import { About } from './screens/About';
import { ExamReview } from './screens/ExamReview';
import type { ExamSession } from './exam-review/review';
import { preloadVoice } from './speech/voice-library';
import { stopSaying, unlockSpeech } from './speech/say';
import { useHashNavigation } from './navigation/useHashNavigation';
import { OrientationNotice } from './components/OrientationNotice';
import { RestReminder } from './components/RestReminder';
import { OverlayScrollbar } from './components/OverlayScrollbar';
import { QaBadge } from './components/QaBadge';
import { QaJumpMenu } from './components/QaJumpMenu';
import { ClayPanel } from './components/ClayPanel';
import { UiShowcase } from './ui/UiShowcase';
import { PrimaryButton } from './ui/components';
import { Art, ScreenBg, type BgScreen } from './art/Art';
import { useQuizPhoneBackground } from './art/preload-quiz-phone';

type Route =
  | { name: 'home' }
  | { name: 'ui-showcase' }
  | { name: 'locked-grade'; grade: number }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'parent' }
  | { name: 'exam-review' }
  | { name: 'map'; lessonId: string }
  | { name: 'char'; lessonId: string; char: string; step: FlowStep }
  | { name: 'quiz'; lessonId: string; quizIndex: number }
  | { name: 'quiz-bank'; lessonId: string }
  | { name: 'story'; lessonId: string; complete?: boolean };

export function parseHash(hash = location.hash): Route {
  let parts: string[];
  try { parts = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); }
  catch { return { name: 'home' }; }
  if (parts[0] === 'grade' && /^[1-6]$/.test(parts[1] ?? '')) return { name: 'locked-grade', grade: Number(parts[1]) };
  if (parts[0] === 'ui-showcase') return { name: 'ui-showcase' };
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'about') return { name: 'about' };
  if (parts[0] === 'parent') return { name: 'parent' };
  if (parts[0] === 'exam-review') return { name: 'exam-review' };
  // Lesson IDs are lower-case, hyphen-delimited slugs in both content indexes.
  // Reject malformed IDs before indexing the lesson cache or progress.
  if (parts[0] === 'lesson' && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(parts[1] ?? '')) {
    if (parts[2] === 'char' && parts[3]) {
      const step = (['stroke', 'word', 'sentence'] as const).includes(parts[4] as FlowStep)
        ? (parts[4] as FlowStep)
        : 'stroke';
      return { name: 'char', lessonId: parts[1], char: parts[3], step };
    }
    if (parts[2] === 'quiz') {
      const quizIndex = Number.parseInt(parts[3] ?? '0', 10);
      return { name: 'quiz', lessonId: parts[1], quizIndex: Number.isNaN(quizIndex) ? 0 : quizIndex };
    }
    if (parts[2] === 'quiz-bank') return { name: 'quiz-bank', lessonId: parts[1] };
    if (parts[2] === 'story') return { name: 'story', lessonId: parts[1], complete: parts[3] === 'complete' };
    return { name: 'map', lessonId: parts[1] };
  }
  return { name: 'home' };
}

function routeHash(route: Route): string {
  if (route.name === 'home') return '#/';
  if (route.name === 'ui-showcase') return '#/ui-showcase';
  if (route.name === 'locked-grade') return `#/grade/${route.grade}`;
  if (route.name === 'settings' || route.name === 'about' || route.name === 'parent' || route.name === 'exam-review') return `#/${route.name}`;
  if (route.name === 'map') return `#/lesson/${route.lessonId}`;
  if (route.name === 'quiz') return `#/lesson/${route.lessonId}/quiz/${route.quizIndex}`;
  if (route.name === 'quiz-bank') return `#/lesson/${route.lessonId}/quiz-bank`;
  if (route.name === 'story') return `#/lesson/${route.lessonId}/story${route.complete ? '/complete' : ''}`;
  return `#/lesson/${route.lessonId}/char/${encodeURIComponent(route.char)}/${route.step}`;
}

/** 看板 #982：完成畫面「下一關」去向。生字站直接進；題庫／故事站未解鎖回 undefined（右鈕改回地圖，不假裝有下一關）。 */
function nextStageRoute(lesson: Lesson, progress: Progress, next: Station | undefined): Route | undefined {
  if (!next) return undefined;
  if (next.kind === 'char') return { name: 'char', lessonId: lesson.id, char: next.char, step: 'stroke' };
  if (next.kind === 'quiz') return quizUnlocked(lesson, progress, next.quizIndex)
    ? { name: 'quiz', lessonId: lesson.id, quizIndex: next.quizIndex } : undefined;
  if (!storyUnlocked(lesson, progress)) return undefined;
  return next.kind === 'quizBank' ? { name: 'quiz-bank', lessonId: lesson.id } : { name: 'story', lessonId: lesson.id };
}

export default function App() {
  useEffect(() => {
    const unlock = (event: Event) => { if (event.isTrusted) unlockSpeech(); };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('pointerup', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('pointerup', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);
  useEffect(() => preloadVoice(null), []);
  const quizInProgress = useRef(false);
  // 看板 #203：離開測驗確認保留 window.confirm（原生 modal，點外/Esc 即取消、
  // 不誤觸底下；改自訂對話須重做 navigation guard，風險高，故保留並註明）。
  const canLeave = useCallback(() => !quizInProgress.current || window.confirm('要離開嗎？這一輪不會記分'), []);
  const { route, go, priorEntry, previousHash } = useHashNavigation(parseHash, routeHash, canLeave);
  const goBack = (target: Route) => go(target, { back: true });
  // 看板 #122 (#32): closing a learning screen seals its history
  // entries so browser back/forward cannot reopen stroke/word/sentence.
  const goBackSealed = (target: Route) => go(target, { back: true, seal: true });
  const [index, setIndex] = useState<LessonIndex | null>(null);
  const [lessons, setLessons] = useState<Record<string, Lesson>>({});
  const lastReadRawRef = useRef<string | null | undefined>(undefined);
  const externalProgressChangedRef = useRef(false);
  const [progress, setProgress] = useState<Progress>(() => {
    const snapshot = readProgressSnapshot();
    lastReadRawRef.current = snapshot.raw;
    return snapshot.progress;
  });
  const [settings, setSettings] = useState<SettingsType>(() => {
    const s = loadSettings();
    setCurrentSettings(s);
    return s;
  });
  const [settingsError, setSettingsError] = useState(false);
  const [error, setError] = useState('');
  // 看板 #1056（issue #177）：404 後回首頁／換同課的頁，error 清除之外
  // 還要重跑載入 effect，否則 index 未載入或同課 lessonId 不變時
  // effect 不重跑，畫面停在載入中。
  const [loadRetry, setLoadRetry] = useState(0);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const pendingProgressRef = useRef<ProgressSnapshot | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  useEffect(() => {
    if (error) {
      setError('');
      setLoadRetry((n) => n + 1);
    }
    if (route.name === 'home' && location.hash && location.hash !== '#/') go({ name: 'home' }, { replace: true });
    // error 只讀換頁當下的值；列入依賴會在 404 當下立刻清除重試成迴圈。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    if (index) return;
    let stale = false;
    loadIndex()
      .then((loaded) => { if (!stale) setIndex(loaded); })
      .catch((e) => { if (!stale) { console.error(e); setError('load-failed'); } });
    return () => { stale = true; };
  }, [index, loadRetry]);

  const lessonId = 'lessonId' in route ? route.lessonId : null;
  // Use the same known-lesson star total as Home; keep old backup data intact.
  const knownLessonIds = index?.grades.flatMap(g => g.terms.flatMap(term => term.lessons.map(entry => entry.id)));
  const routeLocked = lessonId !== null && knownLessonIds !== undefined &&
    isLessonSupportLocked(progress, lessonId, totalQuizStars(progress, knownLessonIds));
  const accessibleLessonId = index && !routeLocked ? lessonId : null;
  const readyQuizPhoneBackground = useQuizPhoneBackground(accessibleLessonId);
  const quizBackgroundPending = route.name === 'quiz' && !readyQuizPhoneBackground;
  useEffect(() => { preloadVoice(accessibleLessonId); }, [accessibleLessonId]);
  useEffect(() => {
    if (!accessibleLessonId || lessons[accessibleLessonId]) return;
    // 看板 #137（Dot #37）：離開這一課後，舊請求晚回的錯誤不能蓋掉
    // 已開啟的下一課。成功仍按課號進快取；目前課的 404 照常提示，
    // 503 自動重取在 loadLesson 內，不受此 guard 影響。
    let stale = false;
    loadLesson(accessibleLessonId)
      .then((l) => setLessons((prev) => ({ ...prev, [l.id]: l })))
      .catch((e) => { if (!stale) { console.error(e); setError('load-failed'); } });
    return () => { stale = true; };
  }, [accessibleLessonId, lessons, loadRetry]);

  // Saving and exporting must use the same current view. Preserve unsaved
  // work only while the backing storage has not changed.
  const readLatestProgress = useCallback(() => {
    const snapshot = readProgressSnapshot(progressRef.current);
    if (snapshot.raw !== undefined) {
      lastReadRawRef.current = snapshot.raw;
      externalProgressChangedRef.current = false;
    }
    const pending = pendingProgressRef.current;
    const currentPending = pending !== null &&
      (snapshot.raw === undefined || pending.raw === snapshot.raw) ? pending : null;
    return { snapshot, pending: currentPending, current: currentPending?.progress ?? snapshot.progress };
  }, []);

  const synchronizeProgress = useCallback(() => {
    const { snapshot, pending, current } = readLatestProgress();
    if (snapshot.raw === undefined && externalProgressChangedRef.current) return null;
    // A successful export read may observe a newer import or a clear in
    // another tab. Remember that observation so a later read failure cannot
    // resurrect an invalid pending snapshot or the old on-screen progress.
    // This only synchronizes memory; exporting does not write to storage.
    if (snapshot.raw !== undefined && pending === null) {
      pendingProgressRef.current = null;
      progressRef.current = current;
      setProgress(current);
    }
    return current;
  }, [readLatestProgress]);

  // A saved import or clear in another tab must update the current view
  // without waiting for the next foreground timer or writing back old data.
  // Keep the external-change flag if the storage read is refused.
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.storageArea !== localStorage ||
          (event.key !== null && event.key !== storageKey('chinesewords-progress'))) return;
      externalProgressChangedRef.current = true;
      synchronizeProgress();
    };
    const resumed = () => {
      if (document.visibilityState === 'visible') synchronizeProgress();
    };
    window.addEventListener('storage', changed);
    document.addEventListener('visibilitychange', resumed);
    window.addEventListener('pageshow', resumed);
    return () => {
      window.removeEventListener('storage', changed);
      document.removeEventListener('visibilitychange', resumed);
      window.removeEventListener('pageshow', resumed);
    };
  }, [synchronizeProgress]);

  const updateProgress = useCallback((fn: (p: Progress, snapshot: ProgressSnapshot) => Progress | null, requirePersistence = false) => {
    const { snapshot, pending, current } = readLatestProgress();
    const next = fn(current, snapshot);
    if (next === null) return false;
    // Never republish a cached exam from a refused read. Keep ordinary
    // in-memory changes pending until we can check the preceding envelope.
    const deferExamWrite = !requirePersistence && snapshot.raw === undefined
      && (current.examSession !== undefined || externalProgressChangedRef.current);
    const saved = !deferExamWrite && saveProgress(next);
    if (saved) {
      lastReadRawRef.current = JSON.stringify(next);
      pendingProgressRef.current = null;
    } else if (!requirePersistence) {
      pendingProgressRef.current = {
        raw: snapshot.raw === undefined ? (pending !== null ? pending.raw : lastReadRawRef.current) : snapshot.raw,
        progress: next,
      };
    } else if (pending === null) {
      pendingProgressRef.current = null;
      // A rejected explicit import/clear must not apply next, but it may
      // have observed a newer external snapshot. Keep that known current
      // value for a later read failure, just as exporting does.
      if (snapshot.raw !== undefined) {
        progressRef.current = current;
        setProgress(current);
      }
    }
    if (requirePersistence && !saved) return false;
    progressRef.current = next;
    setProgress(next);
    return saved;
  }, [readLatestProgress]);

  const readExamSession = () => readLatestProgress().current.examSession ?? null;
  const updateExamSession = (expected: ExamSession | null, next: ExamSession | null): boolean => {
    const { snapshot, current } = readLatestProgress();
    // Unknown storage cannot establish that the parent has not replaced it.
    if (snapshot.raw === undefined) return false;
    // A parent clear/import in another tab invalidates an old exam screen.
    if (JSON.stringify(current.examSession ?? null) !== JSON.stringify(expected)) return false;
    let accepted = false;
    updateProgress((p, latest) => {
      // The update reads again; validate THAT snapshot too, since another
      // tab can have completed a parent operation after our first read.
      if (latest.raw === undefined || JSON.stringify(p.examSession ?? null) !== JSON.stringify(expected)) return null;
      accepted = true;
      return { ...p, examSession: next };
    });
    return accepted;
  };

  // 看板 #383：first_complete 只送年級數字，不送課號。查不到課號就不送。
  const gradeOfLesson = (id: string): number | null => {
    if (!index) return null;
    for (const g of index.grades) {
      for (const t of g.terms) {
        if (t.lessons.some((l) => l.id === id)) return g.grade;
      }
    }
    return null;
  };

  // 總學習時間：只累計前景實際經過的時間（看板 #124）。
  // 不能在 10 秒 tick 只看當下 visible 就 +10，否則背景 9.5 秒、
  // 回前景 0.75 秒也會多記 10 秒；visibilitychange 時先結算。
  useEffect(
    () => trackForegroundTime((seconds) => updateProgress((p) => addSeconds(p, seconds))),
    [updateProgress],
  );

  useEffect(() => {
    const synchronizeSettings = () => {
      const latest = readSettingsSnapshot();
      if (latest) {
        if (!latest.voice) stopSaying();
        setSettings(latest);
        setCurrentSettings(latest);
        setSettingsError(false);
      } else setSettingsError(true);
    };
    const refreshSettings = (event: StorageEvent) => {
      if (event.storageArea !== localStorage ||
          (event.key !== null && event.key !== SETTINGS_KEY)) return;
      synchronizeSettings();
    };
    // A suspended tab can become visible before its queued storage event.
    // Read the authoritative preferences on resume, without writing them.
    const onResume = () => {
      if (document.visibilityState === 'visible') synchronizeSettings();
    };
    window.addEventListener('storage', refreshSettings);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('pageshow', onResume);
    return () => {
      window.removeEventListener('storage', refreshSettings);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('pageshow', onResume);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<Omit<SettingsType, 'version'>>) => {
    const result = updateSettingsPatch(patch);
    if (result.settings) {
      if (!result.settings.voice) stopSaying();
      setSettings(result.settings);
      setCurrentSettings(result.settings);
    }
    setSettingsError(!result.saved);
  }, []);

  let body: React.ReactNode;
  if (route.name === 'ui-showcase') {
    body = <UiShowcase />;
  } else if (error) {
    body = (
      <main className="screen center-screen">
        <p className="big-message"><Art id="ui/sprout" alt="小芽苗" decorative /> 這一課還沒準備好</p>
        <p>先回首頁選別的課玩吧！</p>
        <div className="sentence-actions">
          <button
            type="button"
            className="big-btn big-btn-primary"
            data-testid="btn-error-home"
            onClick={() => {
              setError('');
              setLoadRetry((n) => n + 1);
              go({ name: 'home' });
            }}
          >
            <Art id="ui/stage-skins/back" decorative /> 回首頁
          </button>
          <button type="button" className="big-btn" onClick={() => location.reload()}>
            再試一次
          </button>
        </div>
      </main>
    );
  } else if (!index) {
    body = <ClayLoading online={isOnline} onBack={() => goBack({ name: 'home' })} />;
  } else if (route.name === 'locked-grade') {
    body = <LockedGrade
      grade={route.grade}
      index={index}
      onSelect={(grade) => index.grades.some((g) => g.grade === grade && g.open)
        ? goBack({ name: 'home' })
        : go({ name: 'locked-grade', grade }, { replace: true })}
      onBack={() => goBack({ name: 'home' })}
      onHome={() => goBack({ name: 'home' })}
    />;
  } else if (route.name === 'home' || routeLocked) {
    body = (
      <Home
        index={index}
        progress={progress}
        onOpenLesson={(id) => go({ name: 'map', lessonId: id })}
        onOpenLockedGrade={(grade) => go({ name: 'locked-grade', grade })}
        onOpenSettings={() => go({ name: 'settings' })}
        onOpenParent={() => go({ name: 'parent' })}
        onOpenAbout={() => go({ name: 'about' })}
        onOpenExamReview={() => go({ name: 'exam-review' })}
        forceSupportPanel={routeLocked}
        onDismissLockedLink={() => go({ name: 'home' }, { replace: true })}
        onConfirmSupport={() => {
          // 看板 #383：家長自行申報確認、非驗證付款（pay_success 帶 plan）。
          paySuccess();
          updateProgress((p) => confirmSupporter(p, true));
        }}
      />
    );
  } else if (route.name === 'exam-review') {
    body = <ExamReview index={index} readSession={readExamSession} saveSession={updateExamSession} onBack={() => goBack({ name: 'home' })} />;
  } else if (route.name === 'settings') {
    body = (
      <Settings
        settings={settings}
        onChange={updateSettings}
        settingsError={settingsError}
        onBack={() => goBack({ name: 'home' })}
      />
    );
  } else if (route.name === 'about') {
    body = <About onBack={() => goBack({ name: 'home' })} />;
  } else if (route.name === 'parent') {
    body = (
      <ParentRecords
        index={index}
        progress={progress}
        onBack={() => goBack({ name: 'home' })}
        onClearProgress={() => updateProgress((p) => confirmSupporter({ ...emptyProgress(), examSession: null }, isSupporter(p)), true)}
        onCancelSupport={() => updateProgress((p) => confirmSupporter(p, false))}
        onRestoreProgress={(p) => updateProgress(() => ({ ...p, examSession: p.examSession ?? null }), true)}
        getProgressForExport={synchronizeProgress}
      />
    );
  } else {
    const lesson = lessons[route.lessonId];
    if (!lesson || quizBackgroundPending) {
      body = <ClayLoading online={isOnline} onBack={() => goBack({ name: 'home' })} />;
    } else if (route.name === 'map') {
      const storyHash = routeHash({ name: 'story', lessonId: lesson.id });
      const completionLessonId = /^#\/lesson\/([^/]+)\/story\/complete$/.exec(priorEntry ?? '')?.[1];
      body = (
        <LessonMap
          lesson={lesson}
          progress={progress}
          returnToStory={previousHash === storyHash || previousHash === `${storyHash}/complete`}
          backLabel={completionLessonId ? '返回上一步' : '回首頁'}
          onBack={() => completionLessonId
            ? goBack({ name: 'story', lessonId: completionLessonId, complete: true })
            : goBack({ name: 'home' })}
          onOpenChar={(char) => go({ name: 'char', lessonId: lesson.id, char, step: 'stroke' })}
          onOpenQuiz={(quizIndex) => { clearQuizReturn(); go({ name: 'quiz', lessonId: lesson.id, quizIndex }); }}
          onOpenQuizBank={() => { clearQuizBankReturn(); go({ name: 'quiz-bank', lessonId: lesson.id }); }}
          onOpenStory={() => go({ name: 'story', lessonId: lesson.id })}
        />
      );
    } else if (route.name === 'quiz' && !quizUnlocked(lesson, progress, route.quizIndex)) {
      body = (
        <main className="screen center-screen" data-testid="locked-quiz">
          <ClayPanel titleId="locked-quiz-title" testId="locked-quiz-panel" onDismissOutside={() => goBack({ name: 'map', lessonId: lesson.id })}>
            <h2 id="locked-quiz-title">小測驗還沒開啟</h2>
            <p>先學完這一組生字，就能做小測驗。</p>
            <div className="clay-panel-actions">
              <PrimaryButton className="big-btn big-btn-primary" onClick={() => goBack({ name: 'map', lessonId: lesson.id })}>回地圖</PrimaryButton>
            </div>
          </ClayPanel>
        </main>
      );
    } else if (route.name === 'quiz') {
      body = (
        <Quiz
          guidesSeen={progress.guidesSeen}
          onGuideSeen={(k) => updateProgress((p) => markGuideSeen(p, k))}
          key={`${lesson.id}-quiz-${route.quizIndex}`}
          lesson={lesson}
          quizIndex={route.quizIndex}
          setInProgress={(value) => { quizInProgress.current = value; }}
          onBack={() => goBack({ name: 'map', lessonId: lesson.id })}
          onNextStage={(() => {
            const target = nextStageRoute(lesson, progress, nextStationAfter(lesson, { kind: 'quiz', quizIndex: route.quizIndex }));
            return target ? () => go(target) : undefined;
          })()}
          onFinish={(result) => {
            const grade = gradeOfLesson(lesson.id);
            if (grade !== null) maybeFirstComplete(grade);
            updateProgress((p) =>
              recordQuiz(p, lesson.id, route.quizIndex, result.stars, result.mistakes),
            );
          }}
        />
      );
    } else if (route.name === 'quiz-bank' && !storyUnlocked(lesson, progress)) {
      body = (
        <main className="screen center-screen" data-testid="locked-quiz-bank">
          <ClayPanel titleId="locked-quiz-bank-title" testId="locked-quiz-bank-panel" onDismissOutside={() => goBack({ name: 'map', lessonId: lesson.id })}>
            <h2 id="locked-quiz-bank-title">題庫挑戰還沒開啟</h2>
            <p>先完成這一課的生字和小測驗，就能挑戰題庫。</p>
            <div className="clay-panel-actions">
              <PrimaryButton className="big-btn big-btn-primary" onClick={() => goBack({ name: 'map', lessonId: lesson.id })}>回地圖</PrimaryButton>
            </div>
          </ClayPanel>
        </main>
      );
    } else if (route.name === 'quiz-bank') {
      body = (
        <QuizBank
          key={`${lesson.id}-quiz-bank`}
          lesson={lesson}
          onBack={() => goBack({ name: 'map', lessonId: lesson.id })}
          onNextStage={(() => {
            const target = nextStageRoute(lesson, progress, nextStationAfter(lesson, { kind: 'quizBank' }));
            return target ? () => go(target) : undefined;
          })()}
        />
      );
    } else if (route.name === 'story' && !storyUnlocked(lesson, progress)) {
      body = (
        <main className="screen center-screen" data-testid="locked-story">
          <ClayPanel titleId="locked-story-title" testId="locked-story-panel" onDismissOutside={() => goBack({ name: 'map', lessonId: lesson.id })}>
            <h2 id="locked-story-title">故事書還沒開啟</h2>
            <p>先完成這一課的生字和小測驗，就能讀故事。</p>
            <div className="clay-panel-actions">
              <PrimaryButton className="big-btn big-btn-primary" onClick={() => goBack({ name: 'map', lessonId: lesson.id })}>回地圖</PrimaryButton>
            </div>
          </ClayPanel>
        </main>
      );
    } else if (route.name === 'story') {
      // 看板 #210：下一課只在同出版社內接續，不跨版本串課
      const allReady = index.grades.flatMap(grade => grade.terms.flatMap(term => term.lessons)).filter(entry => entry.ready);
      const curPublisher = allReady.find(entry => entry.id === lesson.id)?.publisher ?? 'kangxuan';
      const readyLessons = allReady.filter(entry => (entry.publisher ?? 'kangxuan') === curPublisher);
      const position = readyLessons.findIndex(entry => entry.id === lesson.id);
      const nextLesson = position < 0 ? undefined : readyLessons[position + 1];
      const completedView = route.complete && progress.storyRead[lesson.id];
      body = (
        <Storybook
          guidesSeen={progress.guidesSeen}
          onGuideSeen={(k) => updateProgress((p) => markGuideSeen(p, k))}
          key={lesson.id}
          lesson={lesson}
          completedView={Boolean(completedView)}
          stars={(progress.quizStars[lesson.id] ?? []).reduce((a, b) => a + b, 0)}
          onShowCompletion={() => go({ name: 'story', lessonId: lesson.id, complete: true })}
          onNextLesson={nextLesson ? () => go({ name: 'map', lessonId: nextLesson.id }) : undefined}
          onHome={() => go({ name: 'home' }, { back: true, resetScroll: true })}
          onBack={() => completedView ? goBack({ name: 'story', lessonId: lesson.id }) : goBack({ name: 'map', lessonId: lesson.id })}
          onRead={() => {
            const grade = gradeOfLesson(lesson.id);
            if (grade !== null) maybeFirstComplete(grade);
            updateProgress((p) => markStoryRead(p, lesson.id));
          }}
        />
      );
    } else {
      const data = lesson.chars.find((c) => c.char === route.char);
      body = !data ? (
        <main className="screen center-screen">
          <p className="big-message">找不到這個字</p>
          <button
            type="button"
            className="big-btn"
            onClick={() => go({ name: 'map', lessonId: lesson.id })}
          >
            回地圖
          </button>
        </main>
      ) : (
        <CharFlow
          guidesSeen={progress.guidesSeen}
          onGuideSeen={(k) => updateProgress((p) => markGuideSeen(p, k))}
          key={`${lesson.id}-${data.char}`}
          lesson={lesson}
          data={data}
          step={route.step}
          onStepChange={(step) => go({ name: 'char', lessonId: lesson.id, char: data.char, step })}
          onBack={() => {
            // 返回鍵回上一步：拼句→拼詞→筆順→地圖（WEB-PLAN 第 5 節）
            if (route.step === 'sentence' && data.words.length > 0)
              goBackSealed({ name: 'char', lessonId: lesson.id, char: data.char, step: 'word' });
            else if (route.step !== 'stroke')
              goBackSealed({ name: 'char', lessonId: lesson.id, char: data.char, step: 'stroke' });
            else goBackSealed({ name: 'map', lessonId: lesson.id });
          }}
          onBackToMap={() => goBackSealed({ name: 'map', lessonId: lesson.id })}
          dictationPending={dictationPending(progress, lesson.id, data.char)}
          onDictationResult={(score, pending) =>
            updateProgress((p) => recordDictation(p, lesson.id, data.char, score, pending))
          }
          onWritingDone={(mistakes) =>
            updateProgress((p) => recordWriting(p, lesson.id, data.char, mistakes))
          }
          onFinish={() => {
            const grade = gradeOfLesson(lesson.id);
            if (grade !== null) maybeFirstComplete(grade);
            updateProgress((p) => markLearned(p, lesson.id, data.char));
            goBackSealed({ name: 'map', lessonId: lesson.id });
          }}
        />
      );
    }
  }

  const lessonPending = !routeLocked && 'lessonId' in route && (!lessons[route.lessonId] || quizBackgroundPending);
  // Use the artwork matching the existing route state; no change to route or retry behavior.
  const bgScreen: BgScreen | null = routeLocked ? 'home' :
    (error || !index || lessonPending) && !isOnline ? 'load-offline'
    : error ? 'load-error'
    : !index || lessonPending ? 'load-loading'
      : route.name === 'quiz' || route.name === 'quiz-bank' || route.name === 'ui-showcase' ? null
        : route.name === 'map' ? `map-${route.lessonId}`
          : route.name === 'char' ? (`char-${route.step}` as BgScreen)
            : route.name === 'story' && route.complete && progress.storyRead[route.lessonId] ? 'complete'
            : route.name === 'exam-review' ? 'home' : route.name;

  return (
    <SettingsContext.Provider value={settings}>
      {bgScreen && <ScreenBg screen={bgScreen} />}
      {/* 看板 #145：QA 跳關選單，僅 ?qa=1 顯示；福利社鎖不繞過（routeLocked 照常）。 */}
      <QaJumpMenu
        index={index}
        progress={progress}
        currentLesson={lessonId ? lessons[lessonId] ?? null : null}
        onOpenLesson={(id) => go({ name: 'map', lessonId: id })}
        onOpenChar={(id, char) => go({ name: 'char', lessonId: id, char, step: 'stroke' })}
        onOpenQuiz={(id, quizIndex) => go({ name: 'quiz', lessonId: id, quizIndex })}
        onOpenQuizBank={(id) => go({ name: 'quiz-bank', lessonId: id })}
        onOpenStory={(id) => go({ name: 'story', lessonId: id })}
      />
      <QaBadge />
      <div className={`app-shell ${settings.hand === 'left' ? 'hand-left' : 'hand-right'}`}>{body}</div>
      <OverlayScrollbar />
      <RestReminder />
      <OrientationNotice />
    </SettingsContext.Provider>
  );
}

import { confirmSupporter, isLessonSupportLocked, isSupporter, totalQuizStars } from './support/lesson-access';
import { maybeFirstComplete, paySuccess } from './support/events';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lesson, LessonIndex } from './data/types';
import { loadIndex, loadLesson } from './data/load';
import {
  addSeconds,
  emptyProgress,
  readProgressSnapshot,
  PROGRESS_KEY,
  type ProgressSnapshot,
  markLearned,
  markStarted,
  markStoryRead,
  recordQuiz,
  recordWriting,
  saveProgress,
  type Progress,
} from './progress/progress';
import { trackForegroundTime } from './progress/foreground-time';
import { useHashNavigation } from './navigation/useHashNavigation';
import {
  SettingsContext,
  loadSettings,
  SETTINGS_KEY,
  readSettingsSnapshot,
  updateSettingsPatch,
  setCurrentSettings,
  currentSettings,
  type Settings as SettingsType,
} from './settings/settings';
import { Home } from './screens/Home';
import { LessonMap, buildStations, quizUnlocked, storyUnlocked } from './screens/LessonMap';
import { CharFlow, type FlowStep } from './screens/CharFlow';
import { Quiz } from './screens/Quiz';
import { AdvancedQuiz } from './screens/AdvancedQuiz';
import { ADVANCED_LEVELS } from './data/advanced';
import { PictureQuiz } from './screens/PictureQuiz';
import { Storybook } from './screens/Storybook';
import { Parent } from './screens/Parent';
import { Settings } from './screens/Settings';
import { About } from './screens/About';
import { unlockSpeech, sayCompanionLine, stopSaying } from './speech/say';
import {
  createPlayClock,
  tickPlayClock,
  shouldRemindRest,
  localDateKey,
  type PlayClock,
} from './companions/rest';
import { nextCompanionLine } from './components/CompanionBubble';
import { ClayPanel } from './components/ClayPanel';
import { OrientationNotice } from './components/OrientationNotice';
import { phoneSideways } from './support/phone-sideways';
import { YuanyuanFigure } from './components/YuanyuanFigure';
import type { CompanionLine } from './companions/lines';
import { Art, ScreenBg, type BgScreen } from './art/Art';

type Route =
  | { name: 'home' }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'parent' }
  | { name: 'map'; lessonId: string }
  | { name: 'char'; lessonId: string; char: string; step: FlowStep }
  | { name: 'quiz'; lessonId: string; quizIndex: number }
  | { name: 'picquiz'; lessonId: string; groupIndex: number }
  | { name: 'story'; lessonId: string }
  | { name: 'advanced'; lessonId: string };

export function parseHash(hash = location.hash): Route {
  let parts: string[];
  try { parts = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); }
  catch { return { name: 'home' }; }
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'about') return { name: 'about' };
  if (parts[0] === 'parent') return { name: 'parent' };
  // Lesson IDs are lower-case, hyphen-delimited slugs in both content indexes.
  // Reject malformed IDs before indexing the lesson cache or progress.
  if (parts[0] === 'advanced' && /^bpmf-(1[1-9]|20)$/.test(parts[1] ?? '')) {
    return { name: 'advanced', lessonId: parts[1] };
  }
  if (parts[0] === 'lesson' && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(parts[1] ?? '')) {
    if (parts[2] === 'char' && parts[3]) {
      const step = (['image', 'stroke', 'word', 'sentence'] as const).includes(parts[4] as FlowStep)
        ? (parts[4] as FlowStep)
        : parts[1].startsWith('bpmf') ? 'image' : 'stroke';
      return { name: 'char', lessonId: parts[1], char: parts[3], step };
    }
    if (parts[2] === 'quiz') {
      const quizIndex = Number.parseInt(parts[3] ?? '0', 10);
      return { name: 'quiz', lessonId: parts[1], quizIndex: Number.isNaN(quizIndex) ? 0 : quizIndex };
    }
    if (parts[2] === 'picquiz') {
      const groupIndex = Number.parseInt(parts[3] ?? '0', 10);
      return { name: 'picquiz', lessonId: parts[1], groupIndex: Number.isNaN(groupIndex) ? 0 : groupIndex };
    }
    if (parts[2] === 'story') return { name: 'story', lessonId: parts[1] };
    return { name: 'map', lessonId: parts[1] };
  }
  return { name: 'home' };
}

function routeHash(route: Route): string {
  if (route.name === 'home') return '#/';
  if (route.name === 'settings' || route.name === 'about' || route.name === 'parent') return `#/${route.name}`;
  if (route.name === 'advanced') return `#/advanced/${route.lessonId}`;
  if (route.name === 'map') return `#/lesson/${route.lessonId}`;
  if (route.name === 'quiz') return `#/lesson/${route.lessonId}/quiz/${route.quizIndex}`;
  if (route.name === 'picquiz') return `#/lesson/${route.lessonId}/picquiz/${route.groupIndex}`;
  if (route.name === 'story') return `#/lesson/${route.lessonId}/story`;
  return `#/lesson/${route.lessonId}/char/${encodeURIComponent(route.char)}/${route.step}`;
}

const canLeave = () => true;

export default function App() {
  useEffect(() => {
    const unlock = (event: Event) => { if (event.isTrusted) unlockSpeech(); };
    window.addEventListener('pointerup', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerup', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);
  const { route, go } = useHashNavigation(parseHash, routeHash, canLeave);
  const [index, setIndex] = useState<LessonIndex | null>(null);
  const [indexAttempt, setIndexAttempt] = useState(0);
  const [lessons, setLessons] = useState<Record<string, Lesson>>({});
  const [initialProgress] = useState(() => readProgressSnapshot());
  const [progress, setProgress] = useState<Progress>(initialProgress.progress);
  const [settings, setSettings] = useState<SettingsType>(() => {
    const s = loadSettings();
    setCurrentSettings(s);
    return s;
  });
  const [settingsError, setSettingsError] = useState(false);
  const [error, setError] = useState('');
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const pendingProgressRef = useRef<ProgressSnapshot | null>(null);
  // The precise last successful storage read/write, not a reconstructed view.
  // A denied read cannot prove another tab has not imported or cleared data.
  const verifiedProgressRaw = useRef(initialProgress.raw);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => { setError(''); }, [route]);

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
    let active = true;
    loadIndex().then((loaded) => {
      if (active) setIndex(loaded);
    }).catch((e) => {
      if (!active) return;
      console.error(e);
      setError('load-failed');
    });
    return () => { active = false; };
  }, [index, route, indexAttempt]);

  const lessonId = 'lessonId' in route && route.name !== 'advanced' ? route.lessonId : null;
  const advancedId = route.name === 'advanced' ? route.lessonId : null;
  // 40 星福利社鎖也擋進階關直開網址：未開始且滿 40 星回首頁，已開始不鎖。
  const routeLocked = index !== null && (lessonId !== null || advancedId !== null)
    && isLessonSupportLocked(progress, (lessonId ?? advancedId)!, totalQuizStars(progress, index));
  useEffect(() => {
    if (routeLocked) go({ name: 'home' });
  }, [routeLocked]);
  const lessonLoaded = lessonId !== null && Boolean(lessons[lessonId]);
  useEffect(() => {
    if (!index || routeLocked || !lessonId || lessonLoaded) return;
    // 切頁後，舊請求不能覆蓋目前畫面；loadLesson 本身仍可完成快取。
    let active = true;
    loadLesson(lessonId)
      .then((l) => { if (active) setLessons((prev) => ({ ...prev, [l.id]: l })); })
      .catch((e) => {
        if (!active) return;
        console.error(e);
        setError('load-failed');
      });
    return () => { active = false; };
  }, [index, lessonId, lessonLoaded, routeLocked, route]);

  // 看板 #431：first_complete 只送年級數字，不送課號。查不到課號就不送。
  const gradeOfLesson = (id: string): number | null => {
    if (!index) return null;
    for (const g of index.grades) {
      for (const t of g.terms) {
        if (t.lessons.some((l) => l.id === id)) return g.grade;
      }
    }
    return null;
  };

  // Saving and exporting must use the same current view. Preserve unsaved
  // work only while the backing storage has not changed.
  const readLatestProgress = useCallback(() => {
    const snapshot = readProgressSnapshot(progressRef.current);
    if (snapshot.raw !== undefined) verifiedProgressRaw.current = snapshot.raw;
    const pending = pendingProgressRef.current;
    const currentPending = pending !== null &&
      (snapshot.raw === undefined || pending.raw === snapshot.raw) ? pending : null;
    return { snapshot, pending: currentPending, current: currentPending?.progress ?? snapshot.progress };
  }, []);

  const synchronizeProgress = useCallback(() => {
    const { snapshot, pending, current } = readLatestProgress();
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

  // Keep the displayed snapshot in step with another tab's saved progress.
  // This is read-only: do not trigger another save or discard a still-valid
  // local pending snapshot. Read storage again instead of using an older
  // queued event's newValue, and refresh when a suspended page resumes.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== PROGRESS_KEY) return;
      synchronizeProgress();
    };
    const onResume = () => {
      if (document.visibilityState === 'visible') synchronizeProgress();
    };
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('pageshow', onResume);
    return () => {
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('pageshow', onResume);
    };
  }, [synchronizeProgress]);

  const updateProgress = useCallback((fn: (p: Progress) => Progress, requireSaved = false) => {
    const { snapshot, pending, current } = readLatestProgress();
    const next = fn(current);
    // Even when the browser happens to permit setItem, a failed getItem
    // cannot establish the base for a safe read-modify-write.
    const saved = snapshot.raw !== undefined && saveProgress(next);
    if (saved) {
      verifiedProgressRaw.current = JSON.stringify(next);
      pendingProgressRef.current = null;
    } else if (!requireSaved) {
      pendingProgressRef.current = {
        raw: snapshot.raw === undefined
          ? (pending !== null ? pending.raw : verifiedProgressRaw.current)
          : snapshot.raw,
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
    if (requireSaved && !saved) return false;
    progressRef.current = next;
    setProgress(next);
    return saved;
  }, [readLatestProgress]);

  // 定期存檔，切換可見狀態或離開頁面也結算前景實際經過的時間。
  useEffect(
    () => trackForegroundTime((seconds) => updateProgress((p) => addSeconds(p, seconds))),
    [updateProgress],
  );

  // 休息提醒：實際遊玩 12 分鐘（前景＋有互動）後，圓圓溫和說今天到這裡。
  // 只在首頁/地圖顯示，不擋正在進行的關卡；同日只提醒一次。
  const playClockRef = useRef<PlayClock>(createPlayClock(performance.now()));
  const playClockVisibleRef = useRef(document.visibilityState === 'visible');
  // Keep page lifecycle state across routes until pageshow. A visible
  // event alone must not resume the pending reminder or elapsed clock.
  const playClockPageHiddenRef = useRef(false);
  const [restLine, setRestLine] = useState<CompanionLine | null>(null);
  // 看板 #204：休息提醒是對話視窗類 overlay，點視窗外或非按鈕區即消失，
  // 且那一下不誤觸底下操作（capture 攔下），消失後底下照常可操作。
  useEffect(() => {
    if (!restLine) return;
    const blockOutside = (event: Event) => {
      // The mandatory orientation dialog is above the rest banner. Its replay
      // control must keep working, and turning back should reveal the same banner.
      if ((event.target as Element).closest?.('[data-testid="rest-banner"]')) return;
      if ((event.target as Element).closest?.('dialog.orientation-notice[open]')) return;
      event.preventDefault();
      event.stopPropagation();
      // Keep the capture listener until the gesture's click; pointerdown
      // alone does not cancel the click synthesized on mouse/touch release.
      if (event.type === 'click') setRestLine(null);
    };
    document.addEventListener('pointerdown', blockOutside, true);
    document.addEventListener('click', blockOutside, true);
    return () => {
      document.removeEventListener('pointerdown', blockOutside, true);
      document.removeEventListener('click', blockOutside, true);
    };
  }, [restLine]);
  const restPendingRef = useRef(false);
  const restClockDayRef = useRef(localDateKey(new Date()));
  const restHandledOnRef = useRef<string | null>(null);
  useEffect(() => {
    // Once a reminder is consumed (including in another tab), its play time
    // must not be carried into another day's reminder.
    const resetRestRound = () => {
      playClockRef.current = { ...playClockRef.current, activeMs: 0 };
      restPendingRef.current = false;
    };
    const advance = (wallNow: number, visible: boolean, interacted = false) => {
      // Elapsed play time must not jump on a system clock correction; only
      // the calendar-day marker follows the wall clock.
      const now = performance.now();
      const today = localDateKey(new Date(wallNow));
      const previousDay = restClockDayRef.current;
      if (previousDay !== today) {
        const marker = readLatestProgress().current.restRemindedOn;
        if (restHandledOnRef.current === previousDay || marker === previousDay) {
          resetRestRound();
          // A suspended page may reach the new day without a timer tick.
          // Do not settle already-consumed time from the previous day.
          playClockRef.current = { ...playClockRef.current, lastTickAt: now };
        }
        restClockDayRef.current = today;
      }
      playClockRef.current = tickPlayClock(playClockRef.current, now, visible, interacted);
      if (restHandledOnRef.current === today) resetRestRound();
    };
    // Settle the interval using the OLD visibility state at each transition.
    // A suspended page may not run any interval callbacks before it resumes.
    const setPlayClockVisible = (visible: boolean) => {
      const previous = playClockVisibleRef.current;
      if (previous === visible) return;
      advance(Date.now(), previous);
      playClockVisibleRef.current = visible;
    };
    const syncVisibility = () => setPlayClockVisible(!playClockPageHiddenRef.current && document.visibilityState === 'visible');
    const hidePage = () => { playClockPageHiddenRef.current = true; setPlayClockVisible(false); };
    const showPage = () => { playClockPageHiddenRef.current = false; syncVisibility(); };
    const interact = () => {
      advance(Date.now(), playClockVisibleRef.current, true);
    };
    window.addEventListener('pointerdown', interact, true);
    window.addEventListener('keydown', interact, true);
    document.addEventListener('visibilitychange', syncVisibility);
    window.addEventListener('pagehide', hidePage);
    window.addEventListener('pageshow', showPage);
    const t = setInterval(() => {
      const now = Date.now();
      advance(now, playClockVisibleRef.current);
      const today = localDateKey(new Date(now));
      const remindedOn = readLatestProgress().current.restRemindedOn;
      if (remindedOn === today || restHandledOnRef.current === today) {
        restHandledOnRef.current = today;
        resetRestRound();
        return;
      }
      if (shouldRemindRest(playClockRef.current, remindedOn, today)) {
        restPendingRef.current = true;
      }
      // Keep a completed round pending while the page is hidden or pagehide
      // has fired; a background callback must not consume today's reminder.
      // A sideways or still-open orientation notice owns the screen and
      // audio; keep the reminder pending until the child can actually see it.
      if (restPendingRef.current && playClockVisibleRef.current && !phoneSideways()
        && !document.querySelector('dialog.orientation-notice[open]')
        && (route.name === 'home' || route.name === 'map')) {
        restHandledOnRef.current = today;
        resetRestRound();
        const line = nextCompanionLine('ending');
        setRestLine(line);
        updateProgress((p) => ({ ...p, restRemindedOn: today }));
        sayCompanionLine(line);
      }
    }, 5000);
    return () => {
      window.removeEventListener('pointerdown', interact, true);
      window.removeEventListener('keydown', interact, true);
      document.removeEventListener('visibilitychange', syncVisibility);
      window.removeEventListener('pagehide', hidePage);
      window.removeEventListener('pageshow', showPage);
      clearInterval(t);
    };
  }, [route.name, updateProgress, readLatestProgress]);

  useEffect(() => {
    const synchronizeSettings = () => {
      const latest = readSettingsSnapshot();
      if (latest) {
        // Voice-off is also a playback command: stop an active or pending
        // recording in this tab, even on screens without usePromptSpeech.
        if (!latest.voice && currentSettings().voice) stopSaying();
        setSettings(latest);
        setCurrentSettings(latest);
        setSettingsError(false);
      } else setSettingsError(true);
    };
    const refreshSettings = (event: StorageEvent) => {
      if (event.key !== null && event.key !== SETTINGS_KEY) return;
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
      if (!result.settings.voice && currentSettings().voice) stopSaying();
      setSettings(result.settings);
      setCurrentSettings(result.settings);
    }
    setSettingsError(!result.saved);
  }, []);

  // 看板 #985：測驗完成「下一關」＝地圖站點順序（buildStations）的下一站；
  // 無下一站或下一站未解鎖回 null，完成畫面右鈕明寫「回地圖」，不假裝有下一關。
  const nextStationAfter = (
    lesson: Lesson,
    kind: 'quiz' | 'picquiz',
    index: number,
    replace = false,
  ): (() => void) | null => {
    const stations = buildStations(lesson);
    const at = stations.findIndex((st) =>
      kind === 'quiz'
        ? st.kind === 'quiz' && st.quizIndex === index
        : st.kind === 'picquiz' && st.groupIndex === index,
    );
    const next = at >= 0 ? stations[at + 1] : undefined;
    if (!next) return null;
    if (next.kind === 'char')
      return () => go({ name: 'char', lessonId: lesson.id, char: next.char, step: lesson.id.startsWith('bpmf') ? 'image' : 'stroke' }, { replace });
    if (next.kind === 'quiz')
      return quizUnlocked(lesson, progress, next.quizIndex)
        ? () => go({ name: 'quiz', lessonId: lesson.id, quizIndex: next.quizIndex }, { replace })
        : null;
    if (next.kind === 'picquiz')
      return quizUnlocked(lesson, progress, next.groupIndex)
        ? () => go({ name: 'picquiz', lessonId: lesson.id, groupIndex: next.groupIndex }, { replace })
        : null;
    return storyUnlocked(lesson, progress)
      ? () => go({ name: 'story', lessonId: lesson.id }, { replace })
      : null;
  };

  // 看板 #1002：下一課（全部完成時播放鈕/下一關帶去下一課地圖）。
  const nextLessonAfter = (lessonId: string, replace = false): (() => void) | null => {
    if (!index) return null;
    const all = index.grades.flatMap((g) => g.terms.flatMap((t) => t.lessons)).filter((l) => l.ready);
    const at = all.findIndex((l) => l.id === lessonId);
    const next = at >= 0 ? all[at + 1] : undefined;
    return next ? () => go({ name: 'map', lessonId: next.id }, { replace }) : null;
  };

  let body: React.ReactNode;
  if (error) {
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
              if (!index) setIndexAttempt((n) => n + 1);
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
    body = (
      <main className="screen center-screen">
        <p className="big-message"><Art id="ui/rainbow" alt="彩虹" decorative /> 載入中…</p>
        <button
          type="button"
          className="big-btn big-btn-primary"
          data-testid="btn-loading-home"
          onClick={() => go({ name: 'home' })}
        >
          <Art id="ui/stage-skins/back" decorative /> 回首頁
        </button>
      </main>
    );
  } else if (route.name === 'home' || routeLocked) {
    body = (
      <Home
        index={index}
        progress={progress}
        onOpenLesson={(id) => go({ name: 'map', lessonId: id })}
        onOpenAdvanced={(id) => go({ name: 'advanced', lessonId: id })}
        onOpenSettings={() => go({ name: 'settings' })}
        onOpenParent={() => go({ name: 'parent' })}
        onOpenAbout={() => go({ name: 'about' })}
        onConfirmSupport={() => {
          // 看板 #431：家長自行申報確認、非驗證付款（pay_success 帶 plan）。
          paySuccess();
          updateProgress((p) => confirmSupporter(p, true));
        }}
      />
    );
  } else if (route.name === 'settings') {
    body = (
      <Settings
        settings={settings}
        onChange={updateSettings}
        settingsError={settingsError}
        onBack={() => go({ name: 'home' }, { back: true })}
      />
    );
  } else if (route.name === 'about') {
    body = <About onBack={() => go({ name: 'home' }, { back: true })} />;
  } else if (route.name === 'parent') {
    body = (
      <Parent
        index={index}
        progress={progress}
        onBack={() => go({ name: 'home' }, { back: true })}
        onClearProgress={() => updateProgress((p) => confirmSupporter(emptyProgress(), isSupporter(p)), true)}
        onCancelSupport={() => updateProgress((p) => confirmSupporter(p, false))}
        onRestoreProgress={(p) => updateProgress(() => p, true)}
        getProgressForExport={synchronizeProgress}
      />
    );
  } else if (route.name === 'advanced') {
    const level = ADVANCED_LEVELS.find((l) => l.id === route.lessonId);
    body = !level || !level.ready ? (
      <main className="screen center-screen" data-testid="advanced-notready">
        <h2>這一關還在準備中</h2>
        <button type="button" className="big-btn big-btn-primary" onClick={() => go({ name: 'home' })}>回首頁</button>
      </main>
    ) : (
      <AdvancedQuiz
        key={level.id}
        level={level}
        onBack={() => go({ name: 'home' }, { back: true })}
        onStart={() => updateProgress((p) => markStarted(p, level.id))}
        onFinish={(stars, mistakes) =>
          updateProgress((p) => recordQuiz(p, level.id, 0, stars, mistakes))}
      />
    );
  } else {
    const lesson = lessons[route.lessonId];
    if (!lesson) {
      body = (
        <main className="screen center-screen">
          <p className="big-message"><Art id="ui/rainbow" alt="彩虹" decorative /> 載入中…</p>
          <button
            type="button"
            className="big-btn big-btn-primary"
            data-testid="btn-loading-home"
            onClick={() => go({ name: 'home' })}
          >
            <Art id="ui/stage-skins/back" decorative /> 回首頁
          </button>
        </main>
      );
    } else if (route.name === 'map') {
      body = (
        <LessonMap
          lesson={lesson}
          progress={progress}
          onBack={() => go({ name: 'home' }, { back: true })}
          onOpenChar={(char) => go({ name: 'char', lessonId: lesson.id, char, step: lesson.id.startsWith('bpmf') ? 'image' : 'stroke' })}
          onOpenQuiz={(quizIndex) => go({ name: 'quiz', lessonId: lesson.id, quizIndex })}
          onOpenPicQuiz={(groupIndex) => go({ name: 'picquiz', lessonId: lesson.id, groupIndex })}
          onOpenStory={() => go({ name: 'story', lessonId: lesson.id })}
          onNextLesson={nextLessonAfter(lesson.id)}
        />
      );
    } else if (route.name === 'quiz' && !quizUnlocked(lesson, progress, route.quizIndex)) {
      // 看板 #142 / Dot #39：直開小測驗與地圖同一 quizUnlocked 條件，未學完不顯示作答。
      body = (
        <main className="screen center-screen" data-testid="locked-quiz">
          <h2>小測驗還沒開啟</h2>
          <p>先學完這一組符號，就能做小測驗。</p>
          <button type="button" className="big-btn big-btn-primary" onClick={() => go({ name: 'map', lessonId: lesson.id })}>回地圖</button>
        </main>
      );
    } else if (route.name === 'quiz') {
      body = (
        <Quiz
          key={`${lesson.id}-quiz-${route.quizIndex}`}
          lesson={lesson}
          quizIndex={route.quizIndex}
          onBack={() => go({ name: 'map', lessonId: lesson.id }, { back: true })}
          onNext={nextStationAfter(lesson, 'quiz', route.quizIndex, true) ?? nextLessonAfter(lesson.id, true)}
          onFinish={(result) => {
            const grade = gradeOfLesson(lesson.id);
            if (grade !== null) maybeFirstComplete(grade);
            updateProgress((p) =>
              recordQuiz(p, lesson.id, route.quizIndex, result.stars, result.mistakes),
            );
          }}
        />
      );
    } else if (route.name === 'picquiz' && !quizUnlocked(lesson, progress, route.groupIndex)) {
      // 看板 #142 / Dot #39：圖卡複習與小測驗共用同一 quizUnlocked 條件。
      body = (
        <main className="screen center-screen" data-testid="locked-picquiz">
          <h2>圖卡複習還沒開啟</h2>
          <p>先學完這一組符號，就能做圖卡複習。</p>
          <button type="button" className="big-btn big-btn-primary" onClick={() => go({ name: 'map', lessonId: lesson.id })}>回地圖</button>
        </main>
      );
    } else if (route.name === 'picquiz') {
      body = (
        <PictureQuiz
          key={`${lesson.id}-picquiz-${route.groupIndex}`}
          lesson={lesson}
          groupIndex={route.groupIndex}
          onBack={() => go({ name: 'map', lessonId: lesson.id }, { back: true, seal: true })}
          onNext={nextStationAfter(lesson, 'picquiz', route.groupIndex, true) ?? nextLessonAfter(lesson.id, true)}
          onFinish={(result) => {
            const grade = gradeOfLesson(lesson.id);
            if (grade !== null) maybeFirstComplete(grade);
            updateProgress((p) =>
              recordQuiz(p, lesson.id, 10 + route.groupIndex, result.stars, result.mistakes),
            );
          }}
        />
      );
    } else if (route.name === 'story' && !lesson.story?.pages?.length) {
      body = (
        <main className="screen center-screen" data-testid="story-unavailable">
          <h2>這一關沒有故事書</h2>
          <button type="button" className="big-btn big-btn-primary" onClick={() => go({ name: 'map', lessonId: lesson.id })}>回地圖</button>
        </main>
      );
    } else if (route.name === 'story') {
      body = (
        <Storybook
          lesson={lesson}
          onBack={() => go({ name: 'map', lessonId: lesson.id }, { back: true })}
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
      ) : (route.step === 'word' && data.words.length === 0) ||
          (route.step === 'sentence' && data.sentences.length === 0) ? (
        <main className="screen center-screen" data-testid="char-step-unavailable">
          <ClayPanel titleId="char-step-unavailable-title" testId="char-step-unavailable-panel">
            <h2 id="char-step-unavailable-title">這個符號沒有這個練習</h2>
            <button type="button" className="big-btn big-btn-primary" onClick={() => go({ name: 'map', lessonId: lesson.id })}>回地圖</button>
          </ClayPanel>
        </main>
      ) : (
        <CharFlow
          key={`${lesson.id}-${data.char}-${route.step}`}
          lesson={lesson}
          data={data}
          step={route.step}
          onStepChange={(step) => go({ name: 'char', lessonId: lesson.id, char: data.char, step })}
          onBack={() => {
            // 返回鍵回上一步：拼句→拼詞→筆順→地圖（WEB-PLAN 第 5 節）
            if (route.step === 'sentence' && data.words.length > 0)
              go({ name: 'char', lessonId: lesson.id, char: data.char, step: 'word' });
            else if (route.step === 'stroke' && lesson.id.startsWith('bpmf'))
              go({ name: 'char', lessonId: lesson.id, char: data.char, step: 'image' });
            else if (route.step !== 'stroke' && route.step !== 'image')
              go({ name: 'char', lessonId: lesson.id, char: data.char, step: 'stroke' });
            else go({ name: 'map', lessonId: lesson.id }, { back: true, seal: true });
          }}
          onWritingDone={(mistakes) =>
            updateProgress((p) => recordWriting(p, lesson.id, data.char, mistakes))
          }
          onFinish={() => {
            const grade = gradeOfLesson(lesson.id);
            if (grade !== null) maybeFirstComplete(grade);
            updateProgress((p) => markLearned(p, lesson.id, data.char));
            go({ name: 'map', lessonId: lesson.id }, { back: true, seal: true });
          }}
        />
      );
    }
  }

  const lessonPending = !routeLocked && 'lessonId' in route && route.name !== 'advanced' && !lessons[route.lessonId];
  // Use the artwork matching the existing route state; no change to route or retry behavior.
  const bgScreen: BgScreen | null = routeLocked ? 'home' :
    (error || !index || lessonPending) && !isOnline ? 'load-offline'
    : error ? 'load-error'
    : !index || lessonPending ? 'load-loading'
      : route.name === 'quiz' || route.name === 'picquiz' || route.name === 'advanced' ? null
        : route.name === 'map' ? `map-${route.lessonId}`
          : route.name === 'char' ? (`char-${route.step === 'image' ? 'stroke' : route.step}` as BgScreen)
            : route.name;

  return (
    <SettingsContext.Provider value={settings}>
      {bgScreen && <ScreenBg screen={bgScreen} />}
      <div className={`app-shell ${settings.hand === 'left' ? 'hand-left' : 'hand-right'}`}>{body}</div>
      {restLine && (
        <div className="rest-banner" data-testid="rest-banner" role="status"
          onClick={(event) => {
            if (!(event.target as Element).closest('button')) setRestLine(null);
          }}>
          <div className="companion-figure-wrap"><YuanyuanFigure size={88} action="rest" /></div>
          <p>{restLine.text}</p>
          <p>眼睛休息一下，去跟爸爸媽媽說學會的。</p>
          <button
            type="button"
            className="big-btn big-btn-primary"
            data-testid="rest-dismiss"
            onClick={() => setRestLine(null)}
          >
            好，休息一下
          </button>
        </div>
      )}
      <OrientationNotice />
    </SettingsContext.Provider>
  );
}

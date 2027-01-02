import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';
import { storageKey } from '../support/qa-mode';
import { artMediaUrl } from '../media/shared-media';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { LessonIndex, LessonIndexEntry } from '../data/types';
import { hasNeverPlayed, learnedCount, type Progress } from '../progress/progress';
import { hasTaiwanVoice, say } from '../speech/say';
import { Art, ArtStars } from '../art/Art';
import { SupportPanel } from '../components/SupportPanel';
import { isLessonSupportLocked, totalQuizStars } from '../support/lesson-access';
import { CompanionBubble, useCompanionLine } from '../components/CompanionBubble';
import { abilityAction } from '../components/YuanyuanFigure';
import { VoiceHelp } from '../components/VoiceHelp';
import { firstVisitLine } from '../companions/lines';
import { storyProgress, STORY_STAGES } from '../companions/story';
import { readyLessons } from '../data/types';
import { ADVANCED_LEVELS, suggestedAdvancedLevel } from '../data/advanced';

const VOICE_NOTE_KEY = storageKey('bpmf-voice-note-seen');
const HOME_SKINS='art/ui/home-skins/';
// 看板 #735：語音提示決策快取在模組層，Home 重掛（返回首頁）立即同高渲染，
// 不再延遲 800ms 插入把已還原的 scrollY 推走（600→889）。
let voiceNoteDecision: boolean | null = null;
const GRADE_NAMES = ['一', '二', '三', '四', '五', '六'];

export function Home({
  index,
  progress,
  onOpenLesson,
  onOpenAdvanced,
  onOpenSettings,
  onOpenParent,
  onOpenAbout,
  onConfirmSupport,
}: {
  index: LessonIndex;
  progress: Progress;
  onOpenLesson: (id: string) => void;
  onOpenAdvanced?: (id: string) => void;
  onOpenSettings: () => void;
  onOpenParent: () => void;
  onOpenAbout: () => void;
  onConfirmSupport: () => void;
}) {
  const [supportOpen, setSupportOpen] = useState(false);
  // 看板卡 1632：記住上次看的區；第二區音圖未齊前只預覽、不開放。
  const [zone, setZone] = useState<'first' | 'second'>(() => {
    try { return localStorage.getItem(storageKey('bpmf-home-zone')) === 'second' ? 'second' : 'first'; }
    catch { return 'first'; }
  });
  const chooseZone = (next: 'first' | 'second') => {
    setZone(next);
    try { localStorage.setItem(storageKey('bpmf-home-zone'), next); } catch { /* 本次切換照常 */ }
  };
  const suggested = suggestedAdvancedLevel(progress.quizStars);
  const totalStars = totalQuizStars(progress, index);
  const [toast, setToast] = useState('');
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdPointer = useRef<number | null>(null);
  const pageHidden = useRef(false);
  const [showVoiceNote, setShowVoiceNote] = useState(() => voiceNoteDecision ?? false);
  const nextGreeting = useCompanionLine('greeting');
  const greeting = hasNeverPlayed(progress) ? firstVisitLine : nextGreeting;
  const story = storyProgress(progress, readyLessons(index));

  // 沒有台灣語音的裝置：第一次進來提示一次怎麼安裝，之後不再跳（WEB-PLAN 第 10 節）
  useEffect(() => {
    const syncDismissal = () => {
      let seen = false;
      try {
        seen = localStorage.getItem(VOICE_NOTE_KEY) === '1';
      } catch {
        // A denied read must not override the in-memory dismissal.
      }
      if (seen || voiceNoteDecision === false) {
        voiceNoteDecision = false;
        setShowVoiceNote(false);
        return true;
      }
      return false;
    };
    if (syncDismissal()) return;
    const check = () => {
      // Storage notifications may arrive after this queued timer or voice event.
      if (syncDismissal()) return;
      if (!hasTaiwanVoice()) { voiceNoteDecision = true; setShowVoiceNote(true); }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === VOICE_NOTE_KEY || event.key === null) syncDismissal();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncDismissal();
    };
    const t = setTimeout(check, 800);
    window.speechSynthesis?.addEventListener?.('voiceschanged', check);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', syncDismissal);
    return () => {
      clearTimeout(t);
      window.speechSynthesis?.removeEventListener?.('voiceschanged', check);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', syncDismissal);
    };
  }, []);

  const dismissVoiceNote = () => {
    voiceNoteDecision = false;
    setShowVoiceNote(false);
    try {
      localStorage.setItem(VOICE_NOTE_KEY, '1');
    } catch {
      // 存不進去就這次關掉
    }
  };

  // 家長鎖：只接受主要指標持續按住 2 秒。取消或離開首頁時，
  // 不得讓舊計時器在另一個畫面開啟家長頁。
  const cancelActiveHold = () => {
    if (holdTimer.current !== null) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    holdPointer.current = null;
    setHolding(false);
  };
  const orientationBlocked = () => phoneSideways() || !!document.querySelector('dialog.orientation-notice[open]');
  useEffect(() => {
    const sideways = window.matchMedia?.(SIDEWAYS_QUERY);
    const onOrientation = () => { if (sideways?.matches) cancelActiveHold(); };
    sideways?.addEventListener?.('change', onOrientation);
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') cancelActiveHold();
    };
    const onPageHide = () => { pageHidden.current = true; cancelActiveHold(); };
    const onPageShow = () => { pageHidden.current = false; };
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('blur', cancelActiveHold);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      sideways?.removeEventListener?.('change', onOrientation);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('blur', cancelActiveHold);
      document.removeEventListener('visibilitychange', onVisibility);
      if (holdTimer.current !== null) clearTimeout(holdTimer.current);
      holdTimer.current = null;
      holdPointer.current = null;
    };
  }, []);
  const startHold = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0 || holdTimer.current !== null ||
        pageHidden.current || document.visibilityState !== 'visible' || orientationBlocked()) return;
    holdPointer.current = event.pointerId;
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      holdPointer.current = null;
      setHolding(false);
      if (pageHidden.current || document.visibilityState !== 'visible' || orientationBlocked()) return;
      onOpenParent();
    }, 2000);
  };
  const cancelHold = (event: PointerEvent<HTMLButtonElement>) => {
    if (holdPointer.current !== event.pointerId) return;
    cancelActiveHold();
  };
  const endHold = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0 ||
        holdPointer.current !== event.pointerId || holdTimer.current === null) return;
    cancelHold(event);
    setToast('家長頁要長按 2 秒喔');
    say('長按兩秒');
    setTimeout(() => setToast(''), 2200);
  };

  const lessonCard = (l: LessonIndexEntry, i: number) => {
    const learned = learnedCount(progress, l.id);
    const total = [...l.chars].length;
    const label = `第 ${l.lesson} 關`;
    const asset=String(i % 6 + 1);
    const locked = l.ready && isLessonSupportLocked(progress, l.id, totalStars);
    return (
      <button
        key={l.id}
        type="button"
        className={`lesson-card${l.ready ? '' : ' lesson-card-notready'}${locked ? ' lesson-support-locked' : ''}`}
        data-testid="lesson-card"
        data-lesson={l.id}
        data-ready={String(l.ready)}
        data-support-locked={String(locked)}
        aria-label={locked ? `${label} ${l.title}，尚未開放` : l.ready ? undefined : `${label} ${l.title}，準備中`}
        disabled={!l.ready}
        style={{ '--home-card-skin': `url(${artMediaUrl(`${HOME_SKINS}card-${asset}.webp`)})` } as React.CSSProperties}
        onClick={() => locked ? setSupportOpen(true) : onOpenLesson(l.id)}
      >
        <span className="lesson-emoji">
          <Art id={`${l.id}/cover`} alt={`《${l.title}》課卡圖：${l.theme ?? l.title}`} decorative />
        </span>
        <span className="lesson-info" style={{ backgroundImage: `url(${artMediaUrl(`${HOME_SKINS}plaque.webp`)})` }}>
          <span className="lesson-text">
            <span className="lesson-title">{l.title}</span>
            <span className="lesson-no">{label}</span>
            <span className="lesson-chars">{[...l.chars].join(' ')}</span>
          </span>
          <span className="lesson-card-bottom">
            {l.ready ? (
              <span className="lesson-stars" aria-label={`學了 ${learned} 個符號，共 ${total} 個`}>
                <ArtStars count={Math.min(learned, 3)} empty={Math.max(0, 3 - learned)} />
                <span className="lesson-count">{learned}/{total}</span>
              </span>
            ) : <span className="lesson-notready">準備中</span>}
            {l.ready && (locked
              ? <Art id="ui/stage-skins/map-locked" className="lesson-play" decorative />
              : <img className="lesson-play" src={artMediaUrl(`${HOME_SKINS}play.webp`)} alt="" aria-hidden />)}
          </span>
        </span>
      </button>
    );
  };

  return (
    <main className="screen home" style={{'--home-title-tablet':`url(${artMediaUrl(`${HOME_SKINS}title-tablet.webp`)})`,'--home-title-phone':`url(${artMediaUrl(`${HOME_SKINS}title-phone.webp`)})`} as React.CSSProperties}>
      <header className="topbar">
        <picture className="home-mascot" aria-hidden="true">
          <source media="(max-width: 640px)" srcSet={artMediaUrl(`${HOME_SKINS}mascot-phone.webp`)} />
          <img src={artMediaUrl('art/ui/stage-skins/map-mascot.webp')} alt="" />
        </picture>
        <h1 className="app-title"><span>幼稚園ㄅㄆㄇ</span></h1>
        <div className="topbar-actions">
          <button
            type="button"
            className="round-btn"
            aria-label="設定"
            data-testid="btn-settings"
            onClick={onOpenSettings}
          >
            <Art id="ui/gear" alt="齒輪" decorative />
          </button>
          <button
            type="button"
            className={`round-btn parent-hold-btn${holding ? ' holding' : ''}`}
            aria-label="家長頁（長按 2 秒）"
            data-testid="btn-parent"
            onPointerDown={startHold}
            onPointerUp={endHold}
            onPointerCancel={cancelHold}
            onPointerLeave={cancelHold}
            onLostPointerCapture={cancelHold}
            onContextMenu={(e) => e.preventDefault()}
          >
            <Art id="ui/stage-skins/parent-hold-disc" className="clay-parent-hold-disc" decorative />
            <Art id="ui/family" alt="一家人" decorative />
          </button>
        </div>
      </header>

      {showVoiceNote && (
        <div className="voice-note home-voice-note" data-testid="voice-first-note" role="note"
          onClick={(event) => {
            if (!(event.target as Element).closest('button, details')) dismissVoiceNote();
          }}>
          <p><Art id="ui/speaker" alt="喇叭" decorative /> 沒有台灣國語聲音，可能念不準</p>
          <VoiceHelp />
          <button type="button" className="chip-btn" data-testid="voice-note-dismiss" onClick={dismissVoiceNote}>
            知道了
          </button>
        </div>
      )}

      <p className="home-quiz-stars" data-testid="home-quiz-stars"><Art id="ui/star" decorative /> 已獲得 {totalStars} 顆星</p>

      <CompanionBubble line={greeting} testId="home-greeting"
        action={story.completedGroups > 0 ? abilityAction(story.abilities[story.completedGroups - 1]) : undefined} />
      <section className="story-progress" data-testid="story-progress" aria-label="圓圓的本領">
        <p data-testid="story-segment">{story.currentSegment}</p>
        <p>
          圓圓會 {story.completedGroups} 個本領
          {story.nextAbility ? `，下一個是「${story.nextAbility}」` : '，全部都學會了'}
        </p>
        <div className="story-abilities">
          {STORY_STAGES.map((stage, i) => (
            <span
              key={stage.ability}
              className={`story-ability${i < story.completedGroups ? '' : ' story-ability-locked'}`}
              data-testid="story-ability"
              data-unlocked={String(i < story.completedGroups)}
            >
              {stage.ability}
            </span>
          ))}
        </div>
      </section>

      {index.grades.length > 1 && <div className="grade-row" role="group" aria-label="選年級">
        {index.grades.map((g) => (
          <button
            key={g.grade}
            type="button"
            className={`grade-card${g.open ? ' grade-open' : ' grade-locked'}`}
            style={{ backgroundImage: `url(${artMediaUrl(`${HOME_SKINS}grade-${g.grade}.webp`)})` }}
            data-testid="grade-card"
            data-grade={g.grade}
            data-open={String(g.open)}
            disabled={!g.open}
            aria-label={
              g.open
                ? `${GRADE_NAMES[g.grade - 1]}年級，${g.lessonCount} 課，${g.charCount} 字`
                : `${GRADE_NAMES[g.grade - 1]}年級，即將推出`
            }
          >
            <span className="grade-name">{GRADE_NAMES[g.grade - 1]}年級</span>
            {g.open ? (
              <span className="grade-meta">
                {g.lessonCount} 課・{g.charCount} 字
              </span>
            ) : (
              <span className="grade-meta"><Art id="ui/lock" alt="鎖頭" decorative /> 即將推出</span>
            )}
          </button>
        ))}
      </div>}

      <div className="zone-row" role="group" aria-label="選區" data-testid="zone-row">
        <button type="button" className={`zone-chip${zone === 'first' ? ' zone-chip-on' : ''}`}
          data-testid="zone-first" aria-pressed={zone === 'first'} onClick={() => chooseZone('first')}>
          第一區 1–10 關
        </button>
        <button type="button" className={`zone-chip${zone === 'second' ? ' zone-chip-on' : ''}`}
          data-testid="zone-second" aria-pressed={zone === 'second'} onClick={() => chooseZone('second')}>
          第二區 11–20 關
        </button>
      </div>

      {zone === 'second' ? (
        <section className="term-section" data-testid="advanced-zone" aria-label="第二區 11 到 20 關">
          {(['聲調', '兩塊拼'] as const).map((section) => (
            <div key={section}>
              <h2 className="advanced-section-title">{section}</h2>
              <div className="lesson-grid">
                {ADVANCED_LEVELS.filter((l) => l.section === section).map((l) => {
                  const stars = progress.quizStars[l.id]?.[0] ?? 0;
                  // 40 星福利社鎖同 1–10 關：未開始的進階關滿 40 星鎖住，已開始不鎖。
                  const locked = l.ready && isLessonSupportLocked(progress, l.id, totalStars);
                  return (
                    <button key={l.id} type="button" className={`lesson-card${l.ready ? '' : ' lesson-card-notready'}${locked ? ' lesson-support-locked' : ''}`}
                      data-testid="advanced-card" data-lesson={l.id} data-ready={String(l.ready)}
                      data-support-locked={String(locked)}
                      disabled={!l.ready}
                      onClick={() => locked ? setSupportOpen(true) : onOpenAdvanced?.(l.id)}
                      aria-label={`第 ${l.lesson} 關 ${l.title}，${locked ? '尚未開放' : l.ready ? '可以玩' : '準備中'}`}>
                      <span className="lesson-info">
                        <span className="lesson-text">
                          <span className="lesson-title">{l.title}</span>
                          <span className="lesson-no">第 {l.lesson} 關</span>
                          {suggested === l.id && <span className="lesson-chars">建議下一關</span>}
                        </span>
                        <span className="lesson-card-bottom">
                          {locked
                            ? <Art id="ui/stage-skins/map-locked" className="lesson-play" decorative />
                            : stars > 0
                            ? <span className="lesson-stars"><ArtStars count={stars} empty={3 - stars} /></span>
                            : <span className="lesson-notready">{l.ready ? '可以玩' : '準備中'}</span>}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      ) : index.grades
        .filter((g) => g.open)
        .map((g) =>
          g.terms.map((t) => (
            <section key={`${g.grade}-${t.term}`} className="term-section">
              <h2 className="term-title home-visually-hidden">
                注音符號關卡
              </h2>
              <div className="lesson-grid">{t.lessons.map(lessonCard)}</div>
            </section>
          )),
        )}

      <footer className="home-footer">
        {index.versions.length > 1 && <div className="version-row" role="group" aria-label="選版本">
          {index.versions.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`version-chip${v.open ? ' version-open' : ' version-locked'}`}
              data-testid="version-chip"
              data-version={v.id}
              data-open={String(v.open)}
              disabled={!v.open}
              aria-label={v.open ? v.name : `${v.name}，即將推出`}
            >
              {v.name}
              {!v.open && <> <Art id="ui/lock" alt="鎖頭" decorative /></>}
            </button>
          ))}
        </div>}
        <button type="button" className="chip-btn" data-testid="btn-about" onClick={onOpenAbout}>
          關於
        </button>
        <span className="build-time" data-testid="build-time">更新 {__BUILD_TIME__}</span>
      </footer>
      {supportOpen && <SupportPanel fromLockedLesson onClose={() => setSupportOpen(false)} onConfirm={() => {
        onConfirmSupport();
        setSupportOpen(false);
        say('謝謝您的支持');
      }} />}
      {toast && (
        <div className="toast" role="status" data-testid="toast" onClick={() => setToast('')}>
          {toast}
        </div>
      )}
    </main>
  );
}

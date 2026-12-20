import { useEffect, useRef, useState } from 'react';
import './r3-home.css';
import type { LessonIndex, LessonIndexEntry } from '../data/types';
import { learnedCount, lessonQuizStarTotal, type Progress } from '../progress/progress';
import { hasVivianVoice } from '../speech/voice-library';
import { hasTaiwanVoice, say } from '../speech/say';
import { Art, ArtStars } from '../art/Art';
import { GRADE_NAMES } from './ClayEntry';
import { ParentHoldGate } from '../components/ParentHoldGate';
import { SupportPanel } from '../components/SupportPanel';
import { isLessonSupportLocked, totalQuizStars } from '../support/lesson-access';
import { townState } from '../story/town';
import { CompanionStage } from '../components/CompanionStage';
import { storageKey } from '../support/qa-mode';
import { useDismissOutside } from '../components/dismiss-outside';

const HOME_SKINS=`${import.meta.env.BASE_URL}art/ui/home-skins/`;

export function Home({
  index,
  progress,
  onOpenLesson,
  onOpenLockedGrade,
  onOpenSettings,
  onOpenParent,
  onOpenAbout,
  onConfirmSupport,
  forceSupportPanel = false,
  onDismissLockedLink,
}: {
  index: LessonIndex;
  progress: Progress;
  onOpenLesson: (id: string) => void;
  onOpenLockedGrade: (grade: number) => void;
  onOpenSettings: () => void;
  onOpenParent: () => void;
  onOpenAbout: () => void;
  onConfirmSupport: () => void;
  forceSupportPanel?: boolean;
  onDismissLockedLink?: () => void;
}) {
  const [supportOpen, setSupportOpen] = useState(false);
  const voiceNoteRef = useRef<HTMLDetailsElement>(null); // 看板 #203 語音提示點外消失
  const totalStars = totalQuizStars(progress);
  const [parentGate, setParentGate] = useState(false);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdFired = useRef(false);
  const [showVoiceNote, setShowVoiceNote] = useState(false);
  // 看板 #210：版本選擇（康軒／南一可選、翰林鎖定）。選擇記在 localStorage，
  // 課卡、年級計數、小鎮招牌都只算選中版本，進度以 lessonId 分冊不串。
  const [versionId, setVersionId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(storageKey('chinesewords-version'));
      if (saved && index.versions.some((v) => v.id === saved && v.open)) return saved;
    } catch { /* 存不到就用康軒 */ }
    return 'k';
  });
  const publisherOf = (l: LessonIndexEntry) => l.publisher ?? 'kangxuan';
  const versionPublisher: Record<string, string> = { k: 'kangxuan', n: 'nani', h: 'hanlin' };
  const inVersion = (l: LessonIndexEntry) => publisherOf(l) === versionPublisher[versionId];
  const selectVersion = (id: string) => {
    setVersionId(id);
    try { localStorage.setItem(storageKey('chinesewords-version'), id); } catch { /* 略 */ }
  };

  // 沒有台灣語音的裝置：第一次進來提示一次怎麼安裝，之後不再跳（WEB-PLAN 第 10 節）
  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(storageKey('chinesewords-voice-note-seen')) === '1';
    } catch {
      seen = false;
    }
    if (seen) return;
    let alive = true;
    const check = async () => {
      const recorded = await hasVivianVoice();
      if (alive) setShowVoiceNote(!recorded && !hasTaiwanVoice());
    };
    const t = setTimeout(check, 800);
    window.speechSynthesis?.addEventListener?.('voiceschanged', check);
    return () => {
      alive = false;
      clearTimeout(t);
      window.speechSynthesis?.removeEventListener?.('voiceschanged', check);
    };
  }, []);

  const dismissVoiceNote = () => {
    setShowVoiceNote(false);
    try {
      localStorage.setItem(storageKey('chinesewords-voice-note-seen'), '1');
    } catch {
      // 存不進去就這次關掉
    }
  };

  // 看板 #203：語音提示點外消失且不誤觸底下（第一次點外只關提示）。
  useDismissOutside(showVoiceNote, voiceNoteRef, dismissVoiceNote);

  // 家長鎖：長按 2 秒才進家長頁，短按只提示
  const startHold = () => {
    holdFired.current = false;
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdFired.current = true;
      setHolding(false);
      onOpenParent();
    }, 2000);
  };
  const endHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
    if (!holdFired.current) {
      setParentGate(true);
      say('長按兩秒');
    }
  };

  const lessonCard = (l: LessonIndexEntry, i: number) => {
    const learned = learnedCount(progress, l.id);
    const earnedStars = lessonQuizStarTotal(progress, l.id);
    const total = [...l.chars].length;
    const label = l.lesson === 0 ? '首課' : `第 ${l.lesson} 課`;
    const asset=String(i % 6 + 1);
    // A narrow two-column row cannot fit a long title at the standard type size.
    const wideTitle = [...l.title].length > 8;
    const locked = l.ready && isLessonSupportLocked(progress, l.id, totalStars);
    return (
      <button
        key={l.id}
        type="button"
        className={`lesson-card${wideTitle ? ' lesson-card-wide-title' : ''}${l.ready ? '' : ' lesson-card-notready'}${locked ? ' lesson-support-locked' : ''}`}
        data-testid="lesson-card" data-ui="lesson-card"
        data-lesson={l.id}
        data-ready={String(l.ready)}
        data-support-locked={String(locked)}
        aria-label={locked ? `${label} ${l.title}，尚未開放` : l.ready ? undefined : `${label} ${l.title}，準備中`}
        disabled={!l.ready}
        style={{ '--home-card-skin': `url(${HOME_SKINS}card-${asset}.webp)` } as React.CSSProperties}
        onClick={() => locked ? setSupportOpen(true) : onOpenLesson(l.id)}
      >
        <span className="lesson-emoji">
          <Art id={`${l.id}/cover`} alt={`《${l.title}》課卡圖：${l.theme ?? l.title}`} decorative />
        </span>
        <span className="lesson-info" style={{ backgroundImage: `url(${HOME_SKINS}plaque.webp)` }}>
          <span className="lesson-text">
            <span className="lesson-title">{l.title}</span>
            <span className="lesson-no">{label}</span>
            <span className="lesson-chars r3-home-desktop-copy">{[...l.chars].join(' ')}</span>
          </span>
          <span className="lesson-card-bottom">
            {l.ready ? (
              <span className="lesson-card-stats">
                <span className="lesson-stars" data-testid="card-star-count">
                  <ArtStars count={earnedStars > 0 ? 1 : 0} empty={earnedStars > 0 ? 0 : 1} />
                  <span>{earnedStars} 顆星</span>
                </span>
                <span className="lesson-count" aria-label={`學了 ${learned} 個字，共 ${total} 個`}>{learned}/{total}</span>
              </span>
            ) : <span className="lesson-notready">準備中</span>}
            {l.ready && (locked
              ? <Art id="ui/stage-skins/map-locked" className="lesson-play" decorative />
              : <img className="lesson-play" src={`${HOME_SKINS}play.webp`} alt="" aria-hidden />)}
          </span>
        </span>
      </button>
    );
  };

  return (
    <main className="screen home" style={{'--home-title-tablet':`url(${HOME_SKINS}title-tablet.webp)`,'--home-title-phone':`url(${HOME_SKINS}title-phone.webp)`} as React.CSSProperties}>
      <header className="topbar">
        <picture className="home-mascot" aria-hidden="true">
          <source media="(max-width: 640px)" srcSet={`${HOME_SKINS}mascot-phone.webp`} />
          <img src={`${HOME_SKINS}mascot-tablet.webp`} alt="" />
        </picture>
        <h1 className="app-title"><span>國小認字寫字</span></h1>
        <div className="topbar-actions">
          <button
            type="button"
            className="round-btn ui-icon-btn" data-ui="icon-btn"
            aria-label="設定"
            data-testid="btn-settings"
            onClick={onOpenSettings}
          >
            <Art id="ui/gear" alt="齒輪" decorative />
          </button>
          <button
            type="button"
            className={`round-btn ui-icon-btn parent-hold-btn${holding ? ' holding' : ''}`}
            aria-label="家長頁（長按 2 秒）"
            data-testid="btn-parent"
            onPointerDown={(event) => { if (event.isPrimary && event.button === 0) startHold(); }}
            onPointerUp={(event) => { if (event.isPrimary && event.button === 0 && holdTimer.current) endHold(); }}
            onPointerCancel={() => { if (holdTimer.current) clearTimeout(holdTimer.current); holdTimer.current = null; setHolding(false); }}
            onClick={(event) => { if (event.detail === 0) setParentGate(true); }}
            onPointerLeave={() => {
              if (holdTimer.current) clearTimeout(holdTimer.current);
              holdTimer.current = null;
              setHolding(false);
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            <Art id="ui/stage-skins/parent-hold-disc" className="clay-parent-hold-disc" decorative />
            <Art id="ui/family" alt="一家人" decorative />
          </button>
        </div>
      </header>

      {showVoiceNote && (
        <details ref={voiceNoteRef} className="voice-note home-voice-note" data-testid="voice-first-note">
          <summary><Art id="ui/speaker" alt="喇叭" decorative /> 沒有台灣國語聲音，怎麼裝？</summary>
          <div className="home-voice-help">
            <p>這台裝置還沒有台灣國語聲音，念出來可能不標準。</p>
            <p>iPad：設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文 →「中文（台灣）美佳」。Android 可在系統文字轉語音設定安裝中文（台灣）語音。</p>
            <button type="button" className="chip-btn ui-chip" data-ui="chip" data-testid="voice-note-dismiss" onClick={dismissVoiceNote}>
              知道了
            </button>
          </div>
        </details>
      )}

      {(() => { const town = townState(progress, index.grades.filter((g) => g.open).flatMap((g) => g.terms.flatMap((tm) => tm.lessons.filter(inVersion)))); return (
        <p className="home-town" data-testid="home-town" role="note">
          小鎮招牌亮了 {town.litCount}/{town.totalSigns} 塊。{town.storyLine}
        </p> ); })()}
      <CompanionStage roles={['xiaocheng', 'aju', 'xiaoya']} category="greeting" testId="home-companions" />
      <p className="home-quiz-stars" data-testid="home-quiz-stars"><Art id="ui/star" decorative /> 已獲得 {totalStars} 顆星</p>

      <div className="grade-row" role="group" aria-label="選年級">
        {index.grades.map((g) => {
          const vLessons = g.terms.flatMap((tm) => tm.lessons.filter(inVersion));
          const vLessonCount = g.open ? vLessons.length : g.lessonCount;
          const vCharCount = g.open ? vLessons.reduce((n, l) => n + [...l.chars].length, 0) : g.charCount;
          return (
          <button
            key={g.grade}
            type="button"
            className={`grade-card${g.open ? ' grade-open' : ' grade-locked'}`}
            style={{ backgroundImage: `url(${HOME_SKINS}grade-${g.grade}.webp)` }}
            data-testid="grade-card" data-ui="grade-btn"
            data-grade={g.grade}
            data-open={String(g.open)}
            onClick={g.open ? undefined : () => onOpenLockedGrade(g.grade)}
            aria-label={
              g.open
                ? `${GRADE_NAMES[g.grade - 1]}年級，${vLessonCount} 課，${vCharCount} 字`
                : `${GRADE_NAMES[g.grade - 1]}年級，即將推出`
            }
          >
            <span className="grade-name">{GRADE_NAMES[g.grade - 1]}年級</span>
            {g.open ? (
              <span className="grade-meta">
                {vLessonCount} 課・{vCharCount} 字
              </span>
            ) : (
              <span className="grade-meta"><Art id="ui/lock" alt="鎖頭" decorative /> 即將推出</span>
            )}
          </button>
          );
        })}
      </div>

      {index.grades.filter((g) => g.open).flatMap((g) =>
        (['上', '下'] as const).flatMap((term) => {
          // Different publishers may provide separate groups for the same
          // semester. Render one section only when this edition has cards.
          const lessons = g.terms
            .filter((group) => group.term === term)
            .flatMap((group) => group.lessons.filter(inVersion));
          if (lessons.length === 0) return [];
          return [
            <section key={`${g.grade}-${term}`} className="term-section">
              <h2 className={`term-title${g.grade === 1 && term === '上' ? ' home-visually-hidden' : ''}`}>
                {GRADE_NAMES[g.grade - 1]}年級{term}學期
              </h2>
              <div className="lesson-grid">{lessons.map(lessonCard)}</div>
            </section>,
          ];
        }),
      )}

      <footer className="home-footer">
        <div className="version-row" role="group" aria-label="選版本">
          {index.versions.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`version-chip${v.open ? ' version-open' : ' version-locked'}`}
              data-testid="version-chip"
              data-version={v.id}
              data-open={String(v.open)}
              disabled={!v.open}
              aria-pressed={versionId === v.id}
              aria-label={v.open ? v.name : `${v.name}，即將推出`}
              onClick={v.open ? () => selectVersion(v.id) : undefined}
            >
              {v.name}
              {!v.open && <> <Art id="ui/lock" alt="鎖頭" decorative /></>}
            </button>
          ))}
        </div>
        <button type="button" className="chip-btn ui-chip" data-ui="chip" data-testid="btn-about" onClick={onOpenAbout}>
          關於
        </button>
      </footer>
      {(supportOpen || forceSupportPanel) && <SupportPanel onClose={() => {
        setSupportOpen(false);
        if (forceSupportPanel) onDismissLockedLink?.();
      }} onConfirm={() => {
        onConfirmSupport();
        setSupportOpen(false);
        say('謝謝您的支持');
      }} />}
      {parentGate && <ParentHoldGate onOpen={() => { setParentGate(false); onOpenParent(); }} onClose={() => setParentGate(false)} />}
    </main>
  );
}

import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';
import { artMediaUrl } from '../media/shared-media';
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
import { searchLessons } from '../data/catalog';
import { bookCharCount } from '../exam-review/review';
import { saveGrade, savedGrade, savedVersionId, saveVersionId } from '../settings/book-choice';
import './exam-review.css';

const HOME_SKINS='art/ui/home-skins/';
// Keep the dismissal for this page session even when localStorage rejects it.
let voiceNoteDismissed = false;

export function Home({
  index,
  progress,
  onOpenLesson,
  onOpenLockedGrade,
  onOpenSettings,
  onOpenParent,
  onOpenAbout,
  onOpenExamReview,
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
  onOpenExamReview?: () => void;
  onConfirmSupport: () => void;
  forceSupportPanel?: boolean;
  onDismissLockedLink?: () => void;
}) {
  const [supportOpen, setSupportOpen] = useState(false);
  const voiceNoteRef = useRef<HTMLDetailsElement>(null); // 看板 #203 語音提示點外消失
  // 看板 #222：總星只計 index 已知課，orphan 課不計。
  const knownLessonIds = index.grades.flatMap((g) => g.terms.flatMap((tm) => tm.lessons.map((l) => l.id)));
  const totalStars = totalQuizStars(progress, knownLessonIds);
  const [parentGate, setParentGate] = useState(false);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdFired = useRef(false);
  const pageHidden = useRef(false);
  const [showVoiceNote, setShowVoiceNote] = useState(false);
  // 看板 #210：版本選擇（康軒／南一可選、翰林鎖定）。選擇記在 localStorage，
  // 課卡、年級計數、小鎮招牌都只算選中版本，進度以 lessonId 分冊不串。
  const [versionId, setVersionId] = useState<string>(() => {
    const saved = savedVersionId();
    return saved && index.versions.some((v) => v.id === saved && v.open) ? saved : 'k';
  });
  const publisherOf = (l: LessonIndexEntry) => l.publisher ?? 'kangxuan';
  const versionPublisher: Record<string, string> = { k: 'kangxuan', n: 'nani', h: 'hanlin' };
  const inVersion = (l: LessonIndexEntry) => publisherOf(l) === versionPublisher[versionId];
  const selectVersion = (id: string) => {
    setVersionId(id);
    saveVersionId(id);
  };

  // 看板 #222：搜尋（字／詞／課名→跳課）。語詞索引第一次搜尋才懶載入。
  const [searchQuery, setSearchQuery] = useState('');
  const [searchWords, setSearchWords] = useState<Record<string, string>>({});
  const searchWordsRequested = useRef(false);
  const loadSearchWords = () => {
    if (searchWordsRequested.current) return;
    searchWordsRequested.current = true;
    fetch(`${import.meta.env.BASE_URL}content/search-words.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((j) => setSearchWords(j as Record<string, string>))
      .catch(() => { /* 載不到就只搜字與課名 */ });
  };
  const searchEntries = index.grades.filter((g) => g.open).flatMap((g) =>
    g.terms.flatMap((tm) => tm.lessons.filter((l) => l.ready).map((l) => ({
      lessonId: l.id, title: l.title, chars: l.chars, words: searchWords[l.id] ?? '',
      grade: g.grade, term: tm.term, entry: l,
    }))));
  const searchResults = searchQuery.trim() ? searchLessons(searchEntries, searchQuery).slice(0, 12) : [];
  // 看板 #222：年級卡選中態＋捲到該年級段。
  // 看板 #963：選的版本沒有這個年級時不偷偷換版，說清楚並讓人自己選要看哪一版。
  // 選過的年級會記住：家長頁和總複習的預設跟這裡一樣。
  const [selectedGrade, setSelectedGrade] = useState<number | null>(savedGrade);
  const termSectionRefs = useRef(new Map<number, HTMLElement>());
  const pendingGradeScroll = useRef<number | null>(null);
  const lessonsOf = (grade: number) =>
    index.grades.filter((g) => g.grade === grade && g.open).flatMap((g) => g.terms.flatMap((tm) => tm.lessons));
  const versionName = index.versions.find((v) => v.id === versionId)?.name ?? '';
  const missingGrade = selectedGrade !== null && !lessonsOf(selectedGrade).some(inVersion) ? selectedGrade : null;
  const versionsWithMissingGrade = missingGrade === null ? [] : index.versions.filter((v) =>
    v.open && lessonsOf(missingGrade).some((l) => publisherOf(l) === versionPublisher[v.id]));
  const selectGrade = (grade: number) => {
    setSelectedGrade(grade);
    saveGrade(grade);
    if (lessonsOf(grade).some(inVersion)) {
      termSectionRefs.current.get(grade)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
  const openGradeInVersion = (grade: number, id: string) => {
    pendingGradeScroll.current = grade;
    selectVersion(id);
  };
  useEffect(() => {
    if (pendingGradeScroll.current === null) return;
    const grade = pendingGradeScroll.current;
    pendingGradeScroll.current = null;
    requestAnimationFrame(() =>
      termSectionRefs.current.get(grade)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [versionId]);

  // 沒有台灣語音的裝置：第一次進來提示一次怎麼安裝，之後不再跳（WEB-PLAN 第 10 節）
  useEffect(() => {
    const key = storageKey('chinesewords-voice-note-seen');
    const syncDismissal = () => {
      let seen = false;
      try {
        seen = localStorage.getItem(key) === '1';
      } catch {
        // Storage rejection does not override a dismissal for this session.
      }
      if (seen || voiceNoteDismissed) {
        voiceNoteDismissed = true;
        setShowVoiceNote(false);
        return true;
      }
      return false;
    };
    if (syncDismissal()) return;
    let alive = true;
    const check = async () => {
      if (syncDismissal()) return;
      const recorded = await hasVivianVoice();
      // Re-read after the index finishes: another tab may have dismissed it
      // even if the browser has not delivered the storage event yet.
      if (alive && !syncDismissal()) setShowVoiceNote(!recorded && !hasTaiwanVoice());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) syncDismissal();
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
      alive = false;
      clearTimeout(t);
      window.speechSynthesis?.removeEventListener?.('voiceschanged', check);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', syncDismissal);
    };
  }, []);

  const dismissVoiceNote = () => {
    voiceNoteDismissed = true;
    setShowVoiceNote(false);
    try {
      localStorage.setItem(storageKey('chinesewords-voice-note-seen'), '1');
    } catch {
      // 存不進去就這次關掉
    }
  };

  // 看板 #203：語音提示點外消失且不誤觸底下（第一次點外只關提示）。
  useDismissOutside(showVoiceNote, voiceNoteRef, dismissVoiceNote);

  // 家長鎖：長按 2 秒才進家長頁，短按只提示。
  // 離開首頁時終止尚未完成的手勢，避免舊計時器在別頁開啟家長頁。
  const cancelActiveHold = () => {
    if (holdTimer.current !== null) clearTimeout(holdTimer.current);
    holdTimer.current = null;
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
    };
  }, []);
  const startHold = () => {
    if (pageHidden.current || document.visibilityState !== 'visible' || orientationBlocked()) return;
    holdFired.current = false;
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      holdFired.current = true;
      setHolding(false);
      if (pageHidden.current || document.visibilityState !== 'visible' || orientationBlocked()) return;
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
    // A narrow two-column row cannot fit an 8-character title once the
    // system type size is enlarged (390px at 135% clips it by 21px).
    const wideTitle = [...l.title].length >= 8;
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
          <img src={artMediaUrl(`${HOME_SKINS}mascot-tablet.webp`)} alt="" />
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
            onPointerCancel={cancelActiveHold}
            onLostPointerCapture={cancelActiveHold}
            onClick={(event) => { if (event.detail === 0) setParentGate(true); }}
            onPointerLeave={cancelActiveHold}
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

      <div className="version-row" role="group" aria-label="選課本版本" data-testid="version-row">
        <span className="version-label" aria-hidden>課本</span>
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
      <div className="grade-row" role="group" aria-label="選年級">
        {index.grades.map((g) => {
          const vLessons = g.terms.flatMap((tm) => tm.lessons.filter(inVersion));
          const vLessonCount = g.open ? vLessons.length : g.lessonCount;
          const vCharCount = g.open ? (['上', '下'] as const).reduce((n, term) => n + bookCharCount(index, versionPublisher[versionId], g.grade, term), 0) : g.charCount;
          const missing = g.open && vLessonCount === 0;
          return (
          <button
            key={g.grade}
            type="button"
            className={`grade-card${g.open ? ' grade-open' : ' grade-locked'}${missing ? ' grade-missing' : ''}${selectedGrade === g.grade ? ' grade-selected' : ''}`}
            style={{ backgroundImage: `url(${artMediaUrl(`${HOME_SKINS}grade-${g.grade}.webp`)})` }}
            data-testid="grade-card" data-ui="grade-btn"
            data-grade={g.grade}
            data-open={String(g.open)}
            aria-pressed={selectedGrade === g.grade}
            onClick={g.open ? () => selectGrade(g.grade) : () => onOpenLockedGrade(g.grade)}
            aria-label={
              missing
                ? `${GRADE_NAMES[g.grade - 1]}年級，${versionName}還沒有`
                : g.open
                ? `${GRADE_NAMES[g.grade - 1]}年級，${vLessonCount} 課，${vCharCount} 字`
                : `${GRADE_NAMES[g.grade - 1]}年級，即將推出`
            }
          >
            <span className="grade-name">{GRADE_NAMES[g.grade - 1]}年級</span>
            {g.open ? (
              <span className="grade-meta">
                {missing ? '這版還沒有' : <>{vLessonCount} 課<span className="grade-meta-chars">・{vCharCount} 字</span></>}
              </span>
            ) : (
              <span className="grade-meta"><Art id="ui/lock" alt="鎖頭" decorative /> 即將推出</span>
            )}
          </button>
          );
        })}
      </div>

      {missingGrade !== null && (
        <section className="grade-missing-note" data-testid="grade-missing-note" role="status">
          <p>{versionName}還沒有{GRADE_NAMES[missingGrade - 1]}年級，先看別版：</p>
          <div className="grade-missing-actions">
            {versionsWithMissingGrade.map((v) => (
              <button key={v.id} type="button" className="big-btn" data-ui="secondary-btn" data-testid="grade-missing-switch" data-version={v.id}
                onClick={() => openGradeInVersion(missingGrade, v.id)}>
                看{v.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {(() => { const s = progress.examSession; const resume = s && !s.finished; return (
        <button type="button" className="exam-banner" data-testid="exam-review-banner" style={{ '--exam-banner-skin': `url(${artMediaUrl('art/ui/stage-skins/stroke-title.webp')})`, '--exam-banner-play': `url(${artMediaUrl(`${HOME_SKINS}play.webp`)})` } as React.CSSProperties} onClick={() => onOpenExamReview?.()}>
          期中／期末總複習
          <small>{resume ? `繼續上次進度：第 ${s.round} 輪 ${s.cursor}/${s.queue.length}` : '聽聲音，把考試範圍的字寫一遍'}</small>
        </button> ); })()}

      <div className="home-search">
        <label className="home-search-label" htmlFor="home-search-input">找課程</label>
        <input
          id="home-search-input"
          type="search"
          className="home-search-input"
          data-testid="home-search"
          value={searchQuery}
          placeholder="輸入生字、語詞或課名"
          onFocus={loadSearchWords}
          onChange={(e) => { loadSearchWords(); setSearchQuery(e.target.value); }}
        />
        {searchQuery.trim() && (
          <div className="home-search-results" data-testid="home-search-results">
            {searchResults.length === 0
              ? <p className="home-search-empty" role="status">找不到「{searchQuery.trim()}」的課程</p>
              : searchResults.map((r) => {
                  const locked = isLessonSupportLocked(progress, r.lessonId, totalStars);
                  return (
                    <button
                      key={r.lessonId}
                      type="button"
                      className="home-search-result"
                      data-testid="home-search-result"
                      data-lesson={r.lessonId}
                      onClick={() => locked ? setSupportOpen(true) : onOpenLesson(r.lessonId)}
                    >
                      <span className="home-search-result-title">{r.title}</span>
                      <span className="home-search-result-meta">
                        {GRADE_NAMES[r.grade - 1]}年級{r.term}學期・{r.entry.lesson === 0 ? '首課' : `第 ${r.entry.lesson} 課`}
                      </span>
                    </button>
                  );
                })}
          </div>
        )}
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
            <section key={`${g.grade}-${term}`} className="term-section" data-grade={g.grade}
              ref={(el) => { if (el && term === '上') termSectionRefs.current.set(g.grade, el); }}>
              <h2 className={`term-title${g.grade === 1 && term === '上' ? ' home-visually-hidden' : ''}`}>
                {GRADE_NAMES[g.grade - 1]}年級{term}學期
              </h2>
              <div className="lesson-grid">{lessons.map(lessonCard)}</div>
            </section>,
          ];
        }),
      )}

      <footer className="home-footer">
        <button type="button" className="chip-btn ui-chip" data-ui="chip" data-testid="btn-about" onClick={onOpenAbout}>
          關於
        </button>
      </footer>
      {/* 首頁打開這個視窗只有兩種：點鎖住的課、直接開鎖住的課的網址 */}
      {(supportOpen || forceSupportPanel) && <SupportPanel fromLockedLesson onClose={() => {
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

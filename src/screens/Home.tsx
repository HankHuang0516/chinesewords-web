import { useRef, useState } from 'react';
import type { LessonIndex, LessonIndexEntry } from '../data/types';
import { learnedCount, type Progress } from '../progress/progress';
import { say } from '../speech/say';

const LESSON_EMOJI = ['🔢', '👏', '🧸', '🌳', '🐸', '🔍', '🌸'];
const LESSON_COLORS = ['#fff3bf', '#ffe3ec', '#fff3bf', '#d3f9d8', '#d0ebff', '#e5dbff', '#ffe8cc'];
const GRADE_NAMES = ['一', '二', '三', '四', '五', '六'];

export function Home({
  index,
  progress,
  onOpenLesson,
  onOpenSettings,
  onOpenParent,
}: {
  index: LessonIndex;
  progress: Progress;
  onOpenLesson: (id: string) => void;
  onOpenSettings: () => void;
  onOpenParent: () => void;
}) {
  const [toast, setToast] = useState('');
  const [showAbout, setShowAbout] = useState(false);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdFired = useRef(false);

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
      setToast('家長頁要長按 2 秒喔');
      say('長按兩秒');
      setTimeout(() => setToast(''), 2200);
    }
  };

  const lessonCard = (l: LessonIndexEntry, i: number) => {
    const learned = learnedCount(progress, l.id);
    const total = [...l.chars].length;
    const label = l.lesson === 0 ? '首課' : `第 ${l.lesson} 課`;
    if (!l.ready) {
      return (
        <button
          key={l.id}
          type="button"
          className="lesson-card lesson-card-notready"
          data-testid="lesson-card"
          data-lesson={l.id}
          data-ready="false"
          disabled
          aria-label={`${label} ${l.title}，準備中`}
        >
          <span className="lesson-emoji" aria-hidden>
            🌱
          </span>
          <span className="lesson-no">{label}</span>
          <span className="lesson-title">{l.title}</span>
          <span className="lesson-chars">{[...l.chars].join(' ')}</span>
          <span className="lesson-notready">準備中</span>
        </button>
      );
    }
    return (
      <button
        key={l.id}
        type="button"
        className="lesson-card"
        data-testid="lesson-card"
        data-lesson={l.id}
        data-ready="true"
        style={{ background: LESSON_COLORS[i % LESSON_COLORS.length] }}
        onClick={() => onOpenLesson(l.id)}
      >
        <span className="lesson-emoji" aria-hidden>
          {LESSON_EMOJI[i % LESSON_EMOJI.length]}
        </span>
        <span className="lesson-no">{label}</span>
        <span className="lesson-title">{l.title}</span>
        <span className="lesson-chars">{[...l.chars].join(' ')}</span>
        <span className="lesson-stars" aria-label={`學了 ${learned} 個字，共 ${total} 個`}>
          {'⭐'.repeat(Math.min(learned, 5))}
          {learned > 5 ? ` ×${learned}` : ''}
          <span className="lesson-count">
            {learned}/{total}
          </span>
        </span>
      </button>
    );
  };

  return (
    <main className="screen home">
      <header className="topbar">
        <h1 className="app-title">🌈 認字小路</h1>
        <div className="topbar-actions">
          <button
            type="button"
            className="round-btn"
            aria-label="設定"
            data-testid="btn-settings"
            onClick={onOpenSettings}
          >
            ⚙️
          </button>
          <button
            type="button"
            className={`round-btn parent-hold-btn${holding ? ' holding' : ''}`}
            aria-label="家長頁（長按 2 秒）"
            data-testid="btn-parent"
            onPointerDown={startHold}
            onPointerUp={endHold}
            onPointerLeave={() => {
              if (holdTimer.current) clearTimeout(holdTimer.current);
              setHolding(false);
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            👨‍👩‍👧
          </button>
        </div>
      </header>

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
            aria-label={v.open ? v.name : `${v.name}，即將推出`}
          >
            {v.name}
            {!v.open && ' 🔒'}
          </button>
        ))}
      </div>

      <div className="grade-row" role="group" aria-label="選年級">
        {index.grades.map((g) => (
          <button
            key={g.grade}
            type="button"
            className={`grade-card${g.open ? ' grade-open' : ' grade-locked'}`}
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
              <span className="grade-meta">🔒 即將推出</span>
            )}
          </button>
        ))}
      </div>

      {index.grades
        .filter((g) => g.open)
        .map((g) =>
          g.terms.map((t) => (
            <section key={`${g.grade}-${t.term}`} className="term-section">
              <h2 className="term-title">
                {GRADE_NAMES[g.grade - 1]}年級{t.term}學期
              </h2>
              <div className="lesson-grid">{t.lessons.map(lessonCard)}</div>
            </section>
          )),
        )}

      <footer className="home-footer">
        <button type="button" className="chip-btn" onClick={() => setShowAbout((s) => !s)}>
          關於
        </button>
        {showAbout && (
          <div className="about-box">
            <p>
              資料來源與致謝：kids-chinese、教育部、g0v、Hanzi Writer。生字與注音照康軒一年級教材整理，例句自己寫。
            </p>
            <p>隱私：進度只存在這台裝置，不收集任何資料，沒有廣告、沒有追蹤。</p>
          </div>
        )}
      </footer>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

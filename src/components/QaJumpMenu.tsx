import { useEffect, useState, type CSSProperties } from 'react';
import { readyLessons, type Lesson, type LessonIndex, type LessonIndexEntry } from '../data/types';
import type { Progress } from '../progress/progress';
import { isLessonSupportLocked } from '../support/lesson-access';
import { isQaMode } from '../support/qa-mode';

/**
 * QA 跳關選單（看板 #145，Hank #122）：僅 ?qa=1 顯示。
 * 列全部 ready 課次一點直達地圖；目前課的生字／小測驗／故事站點可直達，
 * 不必逐站解鎖（解鎖邏輯在 LessonMap 的 quizUnlocked/storyUnlocked 與
 * 生字站點，QA 模式才放行）。只影響 QA 存檔（storageKey -qa 後綴）。
 * 40 顆星福利社鎖照常（Hank #124 裁決）：本選單不繞過
 * isLessonSupportLocked，被鎖的課標示「福利社鎖」，點了仍走原本的
 * 支持面板流程。正式模式回傳 null，畫面與現在完全相同。
 */
export function qaJumpLessons(index: LessonIndex | null): LessonIndexEntry[] {
  return index ? readyLessons(index) : [];
}

// 看板 #778：QA 鈕改頁首 fixed（與 #639 in-flow 時同位置），不佔版面、
// 不把 100dvh 畫面下推；面板仍 fixed overlay，點外關閉照舊。
const pill: CSSProperties = {
  position: 'fixed',
  top: 8,
  left: 8,
  display: 'inline-block',
  zIndex: 9998,
  boxSizing: 'border-box',
  padding: '6px 12px',
  borderRadius: 999,
  border: '2px solid #fff',
  background: '#6c3fd4',
  color: '#fff',
  fontSize: 14,
  fontWeight: 700,
  lineHeight: 1.4,
  cursor: 'pointer',
  boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
};

const panel: CSSProperties = {
  position: 'fixed',
  left: 8,
  bottom: 80,
  zIndex: 9998,
  boxSizing: 'border-box',
  width: 'min(320px, calc(100vw - 16px))',
  maxHeight: 'min(70vh, 560px)',
  overflowY: 'auto',
  padding: 12,
  borderRadius: 16,
  background: 'rgba(255,255,255,0.97)',
  color: '#222',
  boxShadow: '0 6px 24px rgba(0,0,0,0.35)',
  fontSize: 14,
};

const itemBtn: CSSProperties = {
  boxSizing: 'border-box',
  padding: '8px 10px',
  borderRadius: 10,
  border: '1px solid #d8d0f0',
  background: '#f4f0ff',
  color: '#222',
  fontSize: 14,
  textAlign: 'left',
  cursor: 'pointer',
};

export function QaJumpMenu({
  index,
  progress,
  currentLesson,
  onOpenLesson,
  onOpenChar,
  onOpenQuiz,
  onOpenQuizBank,
  onOpenStory,
}: {
  index: LessonIndex | null;
  progress: Progress;
  currentLesson: Lesson | null;
  onOpenLesson: (lessonId: string) => void;
  onOpenChar: (lessonId: string, char: string) => void;
  onOpenQuiz: (lessonId: string, quizIndex: number) => void;
  onOpenQuizBank?: (lessonId: string) => void;
  onOpenStory: (lessonId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open ]);

  if (!isQaMode()) return null;
  const lessons = qaJumpLessons(index);
  const jump = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <>
      <button
        type="button"
        style={pill}
        data-testid="qa-jump-btn"
        aria-expanded={open}
        aria-label="QA 跳關選單"
        onClick={() => setOpen((v) => !v)}
      >
        QA 跳關
      </button>
      {open && (
        <>
        {/* 看板 #203：點選單外關閉；backdrop 攔住這一次點擊，不誤觸底下。 */}
        <button type="button" aria-label="關閉跳關選單" data-testid="qa-jump-backdrop"
          onClick={() => setOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 9997, background: 'transparent', border: 0, padding: 0, cursor: 'default' }} />
        <div style={panel} data-testid="qa-jump-menu" role="dialog" aria-label="QA 跳關選單">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>QA 跳關</strong>
            <button
              type="button"
              data-testid="qa-jump-close"
              aria-label="關閉跳關選單"
              onClick={() => setOpen(false)}
              style={{ ...itemBtn, padding: '4px 10px' }}
            >
              關閉
            </button>
          </div>
          {currentLesson && (
            <>
              <p style={{ margin: '10px 0 6px', fontWeight: 700 }}>
                本課站點（{currentLesson.id}）
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {currentLesson.chars.map((c) => (
                  <button
                    key={c.char}
                    type="button"
                    style={itemBtn}
                    data-testid={`qa-jump-char-${c.char}`}
                    onClick={jump(() => onOpenChar(currentLesson.id, c.char))}
                  >
                    {c.char}
                  </button>
                ))}
                {currentLesson.quizzes.map((_, qi) => (
                  <button
                    key={qi}
                    type="button"
                    style={itemBtn}
                    data-testid={`qa-jump-quiz-${qi}`}
                    onClick={jump(() => onOpenQuiz(currentLesson.id, qi))}
                  >
                    小測驗{currentLesson.quizzes.length > 1 ? ` ${qi + 1}` : ''}
                  </button>
                ))}
                {currentLesson.quizBank?.length ? (
                  <button
                    type="button"
                    style={itemBtn}
                    data-testid="qa-jump-quiz-bank"
                    onClick={jump(() => onOpenQuizBank?.(currentLesson.id))}
                  >
                    題庫挑戰
                  </button>
                ) : null}
                <button
                  type="button"
                  style={itemBtn}
                  data-testid="qa-jump-story"
                  onClick={jump(() => onOpenStory(currentLesson.id))}
                >
                  故事書
                </button>
              </div>
            </>
          )}
          <p style={{ margin: '12px 0 6px', fontWeight: 700 }}>全部課次</p>
          {lessons.length === 0 ? (
            <p style={{ margin: 0 }}>課次載入中…</p>
          ) : (
            <div style={{ display: 'grid', gap: 6 }}>
              {lessons.map((entry) => {
                const supportLocked = isLessonSupportLocked(progress, entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    style={itemBtn}
                    data-testid={`qa-jump-lesson-${entry.id}`}
                    onClick={jump(() => onOpenLesson(entry.id))}
                  >
                    {entry.id}〈{entry.title}〉{supportLocked ? '（福利社鎖）' : ''}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        </>
      )}
    </>
  );
}

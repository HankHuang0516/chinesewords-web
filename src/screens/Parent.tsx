import { useEffect, useState } from 'react';
import { readyLessons, type Lesson, type LessonIndex } from '../data/types';
import { loadLesson } from '../data/load';
import { learnedCount, quizStarsOf, type Progress } from '../progress/progress';
import { Art, ArtStars } from '../art/Art';
import './clay-parent.css';

function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

/** 家長頁（長按 2 秒進入）：每課進度、每字描寫紀錄、測驗錯題、總時間、清除進度。 */
export function Parent({
  index,
  progress,
  onBack,
  onClearProgress,
}: {
  index: LessonIndex;
  progress: Progress;
  onBack: () => void;
  onClearProgress: () => void;
}) {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);
  // 只展開有進度的課，其餘收合（家長頁不要太長）；點標題可展開/收合
  const [expandedOverride, setExpandedOverride] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    Promise.all(readyLessons(index).map((l) => loadLesson(l.id)))
      .then((ls) => {
        if (alive) setLessons(ls);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [index]);

  const minutes = Math.floor(progress.totalSeconds / 60);

  return (
    <main className="screen parent-screen clay-parent">
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回首頁" onClick={onBack}>
          <Art id="ui/stage-skins/back" decorative />
        </button>
        <h1 className="map-title"><Art id="ui/stage-skins/parent-title" decorative /><span>家長頁</span></h1>
        <span className="topbar-spacer" />
      </header>

      <p className="parent-total" data-testid="parent-total-time">
        國小認字寫字的總學習時間：{minutes} 分鐘
        {progress.totalSeconds % 60 > 0 && minutes === 0
          ? `（${progress.totalSeconds} 秒）`
          : ''}
      </p>

      {lessons.map((lesson) => {
        const learned = learnedCount(progress, lesson.id);
        const mistakes = progress.quizMistakes.filter((m) => m.lessonId === lesson.id);
        const hasProgress =
          learned > 0 ||
          mistakes.length > 0 ||
          !!progress.storyRead[lesson.id] ||
          lesson.quizzes.some((_, qi) => quizStarsOf(progress, lesson.id, qi) > 0) ||
          Object.values(progress.chars[lesson.id] ?? {}).some((cp) => cp.writeCount > 0);
        const expanded = expandedOverride[lesson.id] ?? hasProgress;
        return (
          <section key={lesson.id} className="parent-lesson" data-testid="parent-lesson" data-lesson={lesson.id} data-expanded={String(expanded)}>
            <h2 className="parent-lesson-title">
              <button
                type="button"
                className="parent-lesson-toggle"
                data-testid="parent-lesson-toggle"
                aria-expanded={expanded}
                aria-label={expanded ? '收合課程紀錄' : '展開課程紀錄'}
                onClick={() =>
                  setExpandedOverride((prev) => ({ ...prev, [lesson.id]: !expanded }))
                }
              >
                <Art id="ui/arrow-right" decorative className={expanded ? "clay-parent-expanded" : undefined} />
              </button>
              {lesson.lesson === 0 ? '首課' : `第 ${lesson.lesson} 課`}〈{lesson.title}〉
              <span className="parent-lesson-meta">
                完成 {learned}／{lesson.chars.length} 個字
                {lesson.quizzes.map((_, qi) => {
                  const s = quizStarsOf(progress, lesson.id, qi);
                  return (
                    <span key={qi} className="parent-quiz-stars">
                      測驗{qi + 1}：{s > 0 ? <ArtStars count={s} /> : '未完成'}
                    </span>
                  );
                })}
                {progress.storyRead[lesson.id] && <span className="parent-quiz-stars">故事書：讀完了 <Art id="ui/book" alt="故事書" decorative /></span>}
              </span>
            </h2>
            {expanded && (
              <>
            <table className="parent-table">
              <thead>
                <tr>
                  <th>字</th>
                  <th>描寫次數</th>
                  <th>錯幾筆</th>
                  <th>最後練習</th>
                </tr>
              </thead>
              <tbody>
                {lesson.chars.map((c) => {
                  const cp = progress.chars[lesson.id]?.[c.char];
                  return (
                    <tr key={c.char}>
                      <td className="parent-char">{c.char}</td>
                      <td>{cp?.writeCount ?? 0}</td>
                      <td>{cp?.mistakes ?? 0}</td>
                      <td>{formatDate(cp?.lastPracticedAt ?? '')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {mistakes.length > 0 && (
              <div className="parent-mistakes">
                <h3>測驗錯過的題目</h3>
                <ul>
                  {mistakes.map((m, i) => {
                    const item = lesson.quizzes[m.quizIndex]?.items[m.itemIndex];
                    if (!item) return null;
                    const shown =
                      item.sentence.slice(0, item.blank) + '＿' + item.sentence.slice(item.blank + 1);
                    return (
                      <li key={i} data-testid="parent-mistake">
                        「{shown}」他選了「{m.chose}」，答案是「{item.answer}」
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
              </>
            )}
          </section>
        );
      })}

      <section className="parent-danger">
        {!confirmClear ? (
          <button
            type="button"
            className="big-btn parent-clear-btn"
            data-testid="btn-clear-progress"
            onClick={() => setConfirmClear(true)}
          >
            清除進度
          </button>
        ) : (
          <div className="parent-confirm" role="alertdialog" aria-label="確定清除進度嗎">
            <p>確定要清除全部進度嗎？星星和紀錄都會不見。</p>
            <div className="sentence-actions">
              <button
                type="button"
                className="big-btn parent-clear-btn"
                data-testid="btn-clear-confirm"
                onClick={() => {
                  onClearProgress();
                  setConfirmClear(false);
                }}
              >
                確定清除
              </button>
              <button type="button" className="big-btn" onClick={() => setConfirmClear(false)}>
                不要
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

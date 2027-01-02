import { isSupporter } from '../support/lesson-access';
import { deserializeProgress, serializeProgress } from '../progress/backup';
import { useEffect, useRef, useState } from 'react';
import { readyLessons, type Lesson, type LessonIndex } from '../data/types';
import { loadLesson } from '../data/load';
import { PICTURE_QUIZ_FIRST_INDEX, pictureMistakeQuestion, repWord } from '../data/picture-quiz';
import { learnedCount, quizStarsOf, type Progress } from '../progress/progress';
import { Art, ArtStars } from '../art/Art';
import './clay-parent.css';
import { ParentFeedback } from '../components/ParentFeedback';
import { ADVANCED_LEVELS } from '../data/advanced';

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
  onCancelSupport,
  onRestoreProgress,
  getProgressForExport,
}: {
  index: LessonIndex;
  progress: Progress;
  onBack: () => void;
  onClearProgress: () => boolean;
  onCancelSupport: () => void;
  onRestoreProgress: (p: Progress) => boolean;
  getProgressForExport: () => Progress;
}) {
  const [lessons, setLessons] = useState<Record<string, Lesson>>({});
  const [unavailable, setUnavailable] = useState<Record<string, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearStatus, setClearStatus] = useState('');
  const [backupStatus, setBackupStatus] = useState('');
  const [pendingRestore, setPendingRestore] = useState<Progress | null>(null);
  const backupSelection = useRef(0);
  // 看板 #204：確認框（清除進度／確認匯入）點框外即取消，
  // 且那一下不誤觸底下操作；框內按鈕照常。
  useEffect(() => {
    if (!confirmClear && !pendingRestore) return;
    const cancelOutside = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest?.('[data-confirm-box]')) return;
      event.preventDefault();
      event.stopPropagation();
      setConfirmClear(false);
      setClearStatus('');
      setPendingRestore(null);
    };
    // 等完整點擊再取消；若在 pointerdown 就卸載確認框，隨後的 click
    // 仍會觸發下方按鈕。capture 同時涵蓋觸控、滑鼠及鍵盤所產生的 click。
    document.addEventListener('click', cancelOutside, true);
    return () => document.removeEventListener('click', cancelOutside, true);
  }, [confirmClear, pendingRestore]);

  const exportBackup = () => {
    // Resolve current saved or pending progress at the instant of export.
    const url = URL.createObjectURL(new Blob([serializeProgress(getProgressForExport())], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = '幼稚園ㄅㄆㄇ-學習進度.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  const chooseBackup = async (file?: File) => {
    if (!file) return;
    const selection = ++backupSelection.current;
    setPendingRestore(null);
    setBackupStatus('');
    if (file.size > 10 * 1024 * 1024) {
      setBackupStatus('這份進度檔太大，沒有匯入。');
      return;
    }
    try {
      const text = await file.text();
      // A late file read must not replace a newer selection or its status.
      if (selection !== backupSelection.current) return;
      setPendingRestore(deserializeProgress(text));
    } catch {
      if (selection !== backupSelection.current) return;
      setBackupStatus('這不是可讀取的學習進度檔，沒有匯入。');
    }
  };
  // 只展開有進度的課，其餘收合（家長頁不要太長）；點標題可展開/收合
  const [expandedOverride, setExpandedOverride] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    setLessons({});
    setUnavailable({});
    for (const entry of readyLessons(index)) {
      loadLesson(entry.id)
        .then((lesson) => {
          if (alive) setLessons((prev) => ({ ...prev, [entry.id]: lesson }));
        })
        .catch(() => {
          if (alive) setUnavailable((prev) => ({ ...prev, [entry.id]: true }));
        });
    }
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
        幼稚園ㄅㄆㄇ的總學習時間：{minutes} 分鐘
        {progress.totalSeconds % 60 > 0 && minutes === 0
          ? `（${progress.totalSeconds} 秒）`
          : ''}
      </p>

      {isSupporter(progress) && (
        <section className="parent-total parent-support-status" data-testid="parent-support-status">
          <span>已加入兩隻小豬福利社（這台裝置）</span>
          <button type="button" className="big-btn" onClick={onCancelSupport}>取消</button>
        </section>
      )}

      <section className="parent-total parent-support-status">
        <button type="button" className="big-btn" onClick={exportBackup}>匯出進度</button>
        <label className="big-btn parent-backup-label">匯入進度
          <input type="file" accept=".json,application/json" onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            void chooseBackup(file);
          }} />
        </label>
        {pendingRestore && (
          <div role="group" aria-label="確認匯入" data-confirm-box data-testid="restore-confirm">
            <p>匯入會取代這台裝置的學習進度和解鎖狀態。</p>
            <button type="button" className="big-btn" onClick={() => {
              if (!onRestoreProgress(pendingRestore)) {
                setBackupStatus('這次無法儲存匯入的進度，原有紀錄未變更。');
                return;
              }
              setPendingRestore(null);
              setBackupStatus('已匯入學習進度。');
            }}>確認匯入</button>
            <button type="button" className="big-btn" onClick={() => setPendingRestore(null)}>不要匯入</button>
          </div>
        )}
        {backupStatus && <p role="status">{backupStatus}</p>}
        <ParentFeedback app="bpmf" appName="幼稚園ㄅㄆㄇ" />
      </section>

      {readyLessons(index).map((entry) => {
        const lesson = lessons[entry.id];
        if (!lesson) {
          return (
            <section key={entry.id} className="parent-lesson" data-testid="parent-lesson-status">
              <p>{`第 ${entry.lesson} 關教材${unavailable[entry.id] ? '暫無法載入' : '載入中'}`}</p>
            </section>
          );
        }
        const learned = learnedCount(progress, lesson.id);
        const mistakes = progress.quizMistakes.filter((m) => m.lessonId === lesson.id);
        const pictureScores = lesson.groups.map((_, groupIndex) =>
          quizStarsOf(progress, lesson.id, PICTURE_QUIZ_FIRST_INDEX + groupIndex));

        const hasProgress =
          learned > 0 ||
          mistakes.length > 0 ||
          pictureScores.some(stars => stars > 0) ||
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
              {`第 ${lesson.lesson} 關`}〈{lesson.title}〉
              <span className="parent-lesson-meta">
                完成 {learned}／{lesson.chars.length} 個符號
                {lesson.quizzes.map((_, qi) => {
                  const s = quizStarsOf(progress, lesson.id, qi);
                  return (
                    <span key={qi} className="parent-quiz-stars">
                      測驗{qi + 1}：{s > 0 ? <ArtStars count={s} /> : '未完成'}
                    </span>
                  );
                })}
                {pictureScores.map((stars, groupIndex) => stars > 0 && (
                  <span className="parent-quiz-stars" key={`picture-${groupIndex}`}>
                    圖卡複習 {groupIndex + 1}：{stars} 顆星
                  </span>
                ))}
                {progress.storyRead[lesson.id] && <span className="parent-quiz-stars">故事書：讀完了 <Art id="ui/book" alt="故事書" decorative /></span>}
              </span>
            </h2>
            {expanded && (
              <>
            <table className="parent-table">
              <thead>
                <tr>
                  <th>符號</th>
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
                    if (m.quizIndex >= PICTURE_QUIZ_FIRST_INDEX) {
                      const groupIndex = m.quizIndex - PICTURE_QUIZ_FIRST_INDEX;
                      const item = pictureMistakeQuestion(lesson, groupIndex, m);
                      if (!item) return (
                        <li key={i} data-testid="parent-mistake">
                          圖卡複習 {groupIndex + 1}：舊紀錄無法確認原題，選擇符號「{m.chose}」
                        </li>
                      );
                      const toSymbol = item.kind === 'pic-to-sym';
                      const word = item.targetWord;
                      const choice = item.choseLabel;
                      const answer = toSymbol ? item.targetSymbol : word;
                      const prompt = toSymbol ? `「${word}」找符號` : `「${item.targetSymbol}」找圖片`;
                      return (
                        <li key={i} data-testid="parent-mistake">
                          <span data-testid="parent-picture-mistake">
                            圖卡複習 {groupIndex + 1}（{toSymbol ? '看圖找符號' : '聽音選圖'}）：{prompt}，他選了「{choice}」，答案是「{answer}」
                          </span>
                        </li>
                      );
                    }
                    const item = lesson.quizzes[m.quizIndex]?.items[m.itemIndex];
                    if (!item) return null;
                    const shown = item.say
                      ? repWord(item.say).trim() || item.art || '聽音選符號'
                      : item.sentence.slice(0, item.blank) + '＿' + item.sentence.slice(item.blank + 1);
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

      <section className="parent-advanced" data-testid="parent-advanced">
        <h2>第二區 11–20 關</h2>
        {(['聲調', '兩塊拼'] as const).map((section) => (
          <p key={section}>{section}：{ADVANCED_LEVELS.filter((l) => l.section === section)
            .map((l) => `第${l.lesson}關 ${progress.quizStars[l.id]?.[0] ?? 0} 星`).join('、')}</p>
        ))}
        {progress.quizMistakes.filter((m) => m.questionId).length > 0 && (
          <ul>{progress.quizMistakes.filter((m) => m.questionId).map((m, i) => (
            <li key={i} data-testid="parent-advanced-mistake">「{m.target ?? m.questionId}」他選了「{m.chose}」</li>
          ))}</ul>
        )}
      </section>

      <section className="parent-danger">
        {!confirmClear ? (
          <button
            type="button"
            className="big-btn parent-clear-btn"
            data-testid="btn-clear-progress"
            onClick={() => { setClearStatus(''); setConfirmClear(true); }}
          >
            清除進度
          </button>
        ) : (
          <div className="parent-confirm" role="alertdialog" aria-label="確定清除進度嗎" data-confirm-box>
            <p>確定要清除全部進度嗎？星星和紀錄都會不見。</p>
            {clearStatus && <p role="status">{clearStatus}</p>}
            <div className="sentence-actions">
              <button
                type="button"
                className="big-btn parent-clear-btn"
                data-testid="btn-clear-confirm"
                onClick={() => {
                  if (!onClearProgress()) {
                    setClearStatus('這次無法儲存清除結果，原有紀錄未清除。');
                    return;
                  }
                  setClearStatus('');
                  setConfirmClear(false);
                }}
              >
                確定清除
              </button>
              <button type="button" className="big-btn" onClick={() => { setClearStatus(''); setConfirmClear(false); }}>
                不要
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

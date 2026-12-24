import { isSupporter, totalQuizStars } from '../support/lesson-access';
import { deserializeProgress, serializeProgress } from '../progress/backup';
import { useEffect, useRef, useState } from 'react';
import { readyLessons, type Lesson, type LessonIndex } from '../data/types';
import { loadLesson } from '../data/load';
import { learnedCount, quizStarsOf, type Progress } from '../progress/progress';
import { Art, ArtStars } from '../art/Art';
import './clay-parent.css';
import { useDismissOutside } from '../components/dismiss-outside';
import { ParentFeedback } from '../components/ParentFeedback';
import { ExamRangeSettings } from './ExamReview';
import { storageKey } from '../support/qa-mode';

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
  const entries = readyLessons(index);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearFailed, setClearFailed] = useState(false);
  const [backupStatus, setBackupStatus] = useState('');
  const [pendingRestore, setPendingRestore] = useState<Progress | null>(null);
  const backupSelection = useRef(0);
  const confirmClearRef = useRef<HTMLDivElement>(null);
  const pendingRestoreRef = useRef<HTMLDivElement>(null);
  // 看板 #203：確認框點外取消且不誤觸底下；選擇仍只由按鈕決定。
  useDismissOutside(confirmClear, confirmClearRef, () => setConfirmClear(false));
  useDismissOutside(Boolean(pendingRestore), pendingRestoreRef, () => setPendingRestore(null));

  const exportBackup = () => {
    // An already-open parent tab can be stale after another tab saves or clears progress.
    const url = URL.createObjectURL(new Blob([serializeProgress(getProgressForExport())], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = '國小認字寫字-學習進度.json';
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
  // 看板 #979：未練課次依版本收合，預設只列練過的課；其他可逐層展開。
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const currentPublisher = (() => {
    try {
      const saved = localStorage.getItem(storageKey('chinesewords-version'));
      return ({ k: 'kangxuan', n: 'nani', h: 'hanlin' } as Record<string, string>)[saved ?? ''] ?? 'kangxuan';
    } catch { return 'kangxuan'; }
  })();

  useEffect(() => {
    let alive = true;
    // One slow or missing lesson must not hide any of the other records.
    for (const { id } of readyLessons(index)) {
      loadLesson(id).then(lesson => {
        if (alive) setLessons(current => ({ ...current, [id]: lesson }));
      }).catch(() => {
        if (alive) setUnavailable(current => ({ ...current, [id]: true }));
      });
    }
    return () => { alive = false; };
  }, [index]);

  const recent = entries.map(({ id }) => {
    const chars = Object.values(progress.chars[id] ?? {});
    const mistakes = progress.quizMistakes.filter(m => m.lessonId === id);
    const hasActivity = chars.some(c => c.learnedAt || c.writeCount > 0)
      || mistakes.length > 0 || Boolean(progress.storyRead[id])
      || progress.quizStars[id]?.some(stars => stars > 0);
    return {
      id,
      hasActivity,
      latest: [...chars.map(c => c.lastPracticedAt), ...mistakes.map(m => m.at)].sort().pop() ?? '',
    };
  }).filter(item => item.hasActivity).sort((a, b) => b.latest.localeCompare(a.latest))[0]?.id;
  const minutes = Math.floor(progress.totalSeconds / 60);
  const seconds = progress.totalSeconds % 60;
  const elapsed = minutes > 0 ? `${minutes} 分鐘 ${seconds} 秒` : `${seconds} 秒`;

  const hasActivity = (id: string) => {
    const chars = Object.values(progress.chars[id] ?? {});
    return chars.some(c => c.learnedAt || c.writeCount > 0)
      || progress.quizMistakes.some(m => m.lessonId === id)
      || Boolean(progress.storyRead[id])
      || progress.quizStars[id]?.some(stars => stars > 0);
  };
  const practiced = entries.filter(e => hasActivity(e.id));
  const publisherName: Record<string, string> = { kangxuan: '康軒版', nani: '南一版', hanlin: '翰林版' };
  const unpracticedGroups = ['kangxuan', 'nani', 'hanlin']
    .map(pub => ({ pub, list: entries.filter(e => (e.publisher ?? 'kangxuan') === pub && !hasActivity(e.id)) }))
    .filter(g => g.list.length > 0)
    .sort((a, b) => Number(b.pub === currentPublisher) - Number(a.pub === currentPublisher));
  const renderLesson = (entry: (typeof entries)[number]) => {
      const lesson = lessons[entry.id];
      const learned = learnedCount(progress, entry.id);
      const mistakes = progress.quizMistakes.filter((m) => m.lessonId === entry.id);
      const expanded = expandedOverride[entry.id] ?? entry.id === recent;
      return (
        <section key={entry.id} className="parent-lesson" data-testid="parent-lesson" data-lesson={entry.id} data-expanded={String(expanded)}>
          <h2 className="parent-lesson-title">
            <button
              type="button"
              className="parent-lesson-toggle"
              data-testid="parent-lesson-toggle"
              aria-expanded={expanded}
              aria-label={expanded ? '收合課程紀錄' : '展開課程紀錄'}
              onClick={() =>
                setExpandedOverride((prev) => ({ ...prev, [entry.id]: !expanded }))
              }
            >
              {expanded ? "收合" : "展開"}
            </button>
            <span className="parent-lesson-name">{entry.lesson === 0 ? '首課' : `第 ${entry.lesson} 課`}〈{entry.title}〉</span>
            <span className="parent-lesson-meta">
              完成 {learned}／{[...entry.chars].length} 個字
              {(lesson?.quizzes ?? progress.quizStars[entry.id] ?? []).map((_, qi) => {
                const s = quizStarsOf(progress, entry.id, qi);
                return (
                  <span key={qi} className="parent-quiz-stars">
                    測驗{qi + 1}：{s > 0 ? <><ArtStars count={s} /><span>{s} 顆星</span></> : '未完成'}
                  </span>
                );
              })}
              {progress.storyRead[entry.id] && <span className="parent-quiz-stars">故事書：讀完了 <Art id="ui/book" alt="故事書" decorative /></span>}
            </span>
          </h2>
          {expanded && (
            <>
          <ul className="r1-practice-records" aria-label="逐字練習紀錄">
            {[...entry.chars].map((char) => {
              const cp = progress.chars[entry.id]?.[char];
              return <li key={char} className="r1-practice-card">
                <strong className="parent-char">{char}</strong>
                <dl>
                  <div><dt>描寫次數</dt><dd>{cp?.writeCount ?? 0}</dd></div>
                  <div><dt>錯幾筆</dt><dd>{cp?.mistakes ?? 0}</dd></div>
                  <div><dt>最後練習</dt><dd>{formatDate(cp?.lastPracticedAt ?? '')}</dd></div>
                </dl>
              </li>;
            })}
          </ul>
          {mistakes.length > 0 && (
            <div className="parent-mistakes">
              <h3>測驗錯過的題目</h3>
              <ul>
                {mistakes.map((m, i) => {
                  const item = lesson?.quizzes[m.quizIndex]?.items[m.itemIndex];
                  if (!item) return <li key={i} data-testid="parent-mistake">測驗 {m.quizIndex + 1} 第 {m.itemIndex + 1} 題，選了「{m.chose}」。{lesson || unavailable[entry.id] ? '原題目前無法顯示。' : '題目載入中。'}</li>;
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
  };
  return (
    <main className="screen parent-screen clay-parent">
      <header className="topbar">
        <button type="button" className="round-btn ui-icon-btn" data-ui="icon-btn" aria-label="回首頁" onClick={onBack}>
          <Art id="ui/stage-skins/back" decorative />
        </button>
        <h1 className="map-title"><Art id="ui/stage-skins/parent-title" decorative /><span>家長頁</span></h1>
        <span className="topbar-spacer" />
      </header>

      <div className="r1-parent-scene">
      <Art id="ui/stage-skins/parent-character-left" className="r1-parent-dad" decorative />
      <Art id="ui/stage-skins/parent-character-right" className="r1-parent-mom" decorative />
      <Art id="ui/stage-skins/map-mascot" className="r1-parent-sprout" decorative />
      <section className="parent-progress-board" aria-label="學習時間與進度備份">
        <h2 className="parent-app-name">國小認字寫字</h2>
        <p className="r1-parent-stars" aria-label={`測驗共 ${totalQuizStars(progress, index.grades.flatMap((g) => g.terms.flatMap((tm) => tm.lessons.map((l) => l.id))))} 顆星`}>
          <Art id="ui/book" decorative />
          <ArtStars count={Math.min(3, totalQuizStars(progress, index.grades.flatMap((g) => g.terms.flatMap((tm) => tm.lessons.map((l) => l.id)))))} empty={3 - Math.min(3, totalQuizStars(progress, index.grades.flatMap((g) => g.terms.flatMap((tm) => tm.lessons.map((l) => l.id)))))} />
          <strong>{totalQuizStars(progress, index.grades.flatMap((g) => g.terms.flatMap((tm) => tm.lessons.map((l) => l.id))))} 顆星</strong>
        </p>
        <p className="parent-total" data-testid="parent-total-time">
          <Art id="ui/pencil" decorative /> 總學習時間：<span className="stroke-count">{elapsed}</span>
        </p>

        {isSupporter(progress) && (
          <section className="parent-total parent-support-status" data-testid="parent-support-status">
            <span>已加入兩隻小豬福利社（這台裝置）</span>
            <button type="button" className="big-btn ui-primary-btn" data-ui="primary-btn" onClick={onCancelSupport}>取消</button>
          </section>
        )}

        <section className="parent-total parent-support-status">
          <button type="button" className="big-btn ui-primary-btn" data-ui="primary-btn" onClick={exportBackup}><Art id="ui/book" decorative /> 匯出進度</button>
          <label className="big-btn ui-primary-btn parent-backup-label" data-ui="primary-btn"><Art id="ui/puzzle" decorative /> 匯入進度
            <input type="file" accept=".json,application/json" onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              void chooseBackup(file);
            }} />
          </label>
          {pendingRestore && (
            <div ref={pendingRestoreRef} role="group" aria-label="確認匯入">
              <p>匯入會取代這台裝置的學習進度和解鎖狀態。</p>
              <button type="button" className="big-btn ui-primary-btn" data-ui="primary-btn" onClick={() => {
                if (!onRestoreProgress(pendingRestore)) {
                  setBackupStatus('瀏覽器無法儲存這份進度，原有紀錄未變更。');
                  return;
                }
                setPendingRestore(null);
                setBackupStatus('已匯入學習進度。');
              }}>確認匯入</button>
              <button type="button" className="big-btn ui-primary-btn" data-ui="primary-btn" onClick={() => { setPendingRestore(null); setBackupStatus(''); }}>不要匯入</button>
            </div>
          )}
          {backupStatus && <p role="status">{backupStatus}</p>}
        </section>

        <ParentFeedback app="chinesewords" appName="國小認字寫字" />
      </section>

      </div>

      <section className="parent-danger">
        {!confirmClear ? (
          <button
            type="button"
            className="big-btn ui-primary-btn parent-clear-btn" data-ui="primary-btn"
            data-testid="btn-clear-progress"
            onClick={() => { setClearFailed(false); setConfirmClear(true); }}
          >
            清除進度
          </button>
        ) : (
          <div ref={confirmClearRef} className="parent-confirm" role="alertdialog" aria-label="確定清除進度嗎">
            {clearFailed
              ? <p key="error" role="alert">無法儲存，進度未清除。</p>
              : <p key="confirm">確定要清除全部進度嗎？星星和紀錄都會不見。</p>}
            <div className="sentence-actions">
              <button
                type="button"
                className="big-btn ui-primary-btn parent-clear-btn" data-ui="primary-btn"
                data-testid="btn-clear-confirm"
                onClick={() => {
                  if (!onClearProgress()) {
                    setClearFailed(true);
                    return;
                  }
                  setConfirmClear(false);
                }}
              >
                確定清除
              </button>
              <button type="button" className="big-btn ui-primary-btn" data-ui="primary-btn" onClick={() => setConfirmClear(false)}>
                不要
              </button>
            </div>
          </div>
        )}
      </section>

      {practiced.length > 0 && (
        <h2 className="parent-group-title">練過的課（{practiced.length} 課）</h2>
      )}
      {practiced.map(renderLesson)}
      {unpracticedGroups.map(({ pub, list }) => (
        <section key={pub} className="parent-group" data-testid="parent-group" data-publisher={pub}>
          <button
            type="button"
            className="big-btn ui-primary-btn parent-group-toggle"
            data-ui="primary-btn"
            data-testid="parent-group-toggle"
            aria-expanded={Boolean(openGroups[pub])}
            onClick={() => setOpenGroups(prev => ({ ...prev, [pub]: !prev[pub] }))}
          >
            {publisherName[pub]}{pub === currentPublisher ? '（目前）' : ''}未練 {list.length} 課・{openGroups[pub] ? '收合' : '展開'}
          </button>
          {openGroups[pub] && list.map(renderLesson)}
        </section>
      ))}

      <ExamRangeSettings index={index} />
    </main>
  );
}

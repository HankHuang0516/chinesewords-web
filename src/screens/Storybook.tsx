import { useEffect, useState } from 'react';
import type { Lesson } from '../data/types';
import { RubyLine } from '../components/Ruby';
import { StarBurst } from '../components/Stars';
import { say, stopSaying } from '../speech/say';

/** 故事書：每頁一句、進頁自動念、左右翻頁，最後一頁撒星星。 */
export function Storybook({
  lesson,
  onBack,
  onRead,
}: {
  lesson: Lesson;
  onBack: () => void;
  onRead: () => void;
}) {
  const pages = lesson.story.pages;
  const [page, setPage] = useState(0);
  const [burst, setBurst] = useState(false);
  const isLast = page === pages.length - 1;
  // 圖從這課例句的 emoji 輪流挑
  const pics = lesson.chars.flatMap((c) => c.sentences.map((s) => s.pic));

  useEffect(() => {
    say(pages[page].text);
    if (isLast) {
      setBurst(true);
      onRead();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const goPage = (n: number) => {
    stopSaying();
    setPage(Math.max(0, Math.min(pages.length - 1, n)));
  };

  return (
    <main className="screen flow-screen story-screen">
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回地圖" onClick={onBack}>
          ⬅️
        </button>
        <h1 className="map-title">📖《{lesson.story.title}》</h1>
        <span className="topbar-spacer" />
      </header>

      <section className="story-body" data-testid="story-page" data-page={page}>
        <div className="emoji-pic story-pic" aria-hidden>
          {pics[page % pics.length] ?? '🌈'}
        </div>
        <RubyLine ruby={pages[page].ruby} size={58} />
        {isLast && (
          <p className="story-done" data-testid="story-done" role="status">
            🎉 {lesson.lesson === 0 ? '首課' : `第 ${lesson.lesson} 課`}完成！
          </p>
        )}
      </section>

      <footer className="story-footer">
        <button
          type="button"
          className="big-btn"
          data-testid="btn-prev-page"
          disabled={page === 0}
          onClick={() => goPage(page - 1)}
        >
          ⬅️ 上一頁
        </button>
        <span className="story-page-no" aria-label={`第 ${page + 1} 頁，共 ${pages.length} 頁`}>
          {page + 1}／{pages.length}
        </span>
        {isLast ? (
          <button
            type="button"
            className="big-btn big-btn-primary"
            data-testid="btn-back-map"
            onClick={onBack}
          >
            回地圖 🗺️
          </button>
        ) : (
          <button
            type="button"
            className="big-btn big-btn-primary"
            data-testid="btn-next-page"
            onClick={() => goPage(page + 1)}
          >
            下一頁 ➡️
          </button>
        )}
      </footer>
      {burst && <StarBurst onDone={() => setBurst(false)} />}
    </main>
  );
}

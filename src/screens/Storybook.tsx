import { useEffect, useState } from 'react';
import { isClayLesson } from '../appInfo';
import type { Lesson } from '../data/types';
import { RubyLine } from '../components/Ruby';
import { StarBurst } from '../components/Stars';
import { say, stopSaying } from '../speech/say';
import { celebrate } from '../fx/celebrate';
import { Art, storyArtId } from '../art/Art';
import { YuanyuanFigure } from '../components/YuanyuanFigure';

// 故事圖：每頁一張插圖，id 由課號＋故事標題＋頁碼＋句子決定（見 docs/art/manifest.json）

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
  const isLast = pages.length > 0 && page === pages.length - 1;
  const clay = isClayLesson(lesson.id);

  useEffect(() => {
    if (!pages.length) return;
    say(pages[page].text);
    if (isLast) {
      setBurst(true);
      celebrate('finish');
      onRead();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const goPage = (n: number) => {
    stopSaying();
    setPage(Math.max(0, Math.min(pages.length - 1, n)));
  };

  // 看板 #168：ㄅㄆㄇ 課程 story 是空佔位（pages: []），直接打 #/lesson/<id>/story
  // 進來不能讀 pages[0].text 崩潰白屏，給回地圖的出口。
  if (!pages.length) {
    return (
      <main className="screen center-screen">
        <p className="big-message">這一課還沒有故事書</p>
        <button type="button" className="big-btn big-btn-primary" onClick={onBack}>回地圖</button>
      </main>
    );
  }

  return (
    <main className={`screen flow-screen story-screen${clay ? ' clay-practice clay-story' : ''}`}>
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回地圖" onClick={onBack}>
          <Art id={clay ? "ui/stage-skins/back" : "ui/arrow-left"} alt="左箭頭" decorative />
        </button>
        <h1 className="map-title">{!clay && <Art id="ui/book" alt="故事書" decorative />}《{lesson.story.title}》</h1>
        {clay ? <button className="round-btn clay-story-say" aria-label="朗讀本頁" type="button" onClick={() => { stopSaying(); say(pages[page].text); }}>
          <Art id="ui/stage-skins/story-say" decorative />
        </button> : <span className="topbar-spacer" />}
      </header>

      <section className="story-body" data-testid="story-page" data-page={page}>
        <div className="emoji-pic story-pic">
          <Art key={page} missingText={clay ? "插圖準備中" : undefined} id={storyArtId(lesson.id, lesson.story.title, page, pages[page].text)} alt={`故事《${lesson.story.title}》第${page + 1}頁：${pages[page].text}`} />
        </div>
        <div className="story-words"><RubyLine ruby={pages[page].ruby} size={clay ? 38 : 58} /></div>
        {isLast && (
          <p className="story-done" data-testid="story-done" role="status">
            <YuanyuanFigure size={80} action="celebrate" />
            <Art id="ui/party" alt="慶祝彩帶" decorative /> {`第 ${lesson.lesson} 關`}完成！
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
          <Art id={clay ? "ui/stage-skins/story-prev" : "ui/arrow-left"} alt="左箭頭" decorative /> 上一頁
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
            回地圖 <Art id="ui/map" alt="地圖" decorative />
          </button>
        ) : (
          <button
            type="button"
            className="big-btn big-btn-primary"
            data-testid="btn-next-page"
            onClick={() => goPage(page + 1)}
          >
            下一頁 <Art id={clay ? "ui/stage-skins/story-next" : "ui/arrow-right"} alt="右箭頭" decorative />
          </button>
        )}
      </footer>
      {burst && <StarBurst onDone={() => setBurst(false)} />}
    </main>
  );
}

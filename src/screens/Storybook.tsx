import { useEffect, useState } from 'react';
import type { Lesson } from '../data/types';
import { RubyLine } from '../components/Ruby';
import { StarBurst } from '../components/Stars';
import { GestureGuide } from '../components/GestureGuide';
import { say, stopSaying } from '../speech/say';

// 故事圖照該頁句子挑：關鍵字對應 emoji（教材 story.pages 沒有 pic 欄位，前端對應）
const STORY_PICS: [string, string][] = [
  ['秋千', '🛝'], ['青蛙', '🐸'], ['星星', '⭐'], ['紅花', '🌹'], ['白花', '🌼'],
  ['花', '🌸'], ['魚', '🐟'], ['小鳥', '🐦'], ['拍拍手', '👏'], ['手指', '🖐️'],
  ['球', '⚽'], ['腳', '🦶'], ['大海', '🌊'], ['山', '⛰️'], ['朋友', '🧑‍🤝‍🧑'],
  ['門', '🚪'], ['早上', '🌅'], ['晚上', '🌙'], ['王子', '🤴'], ['小路', '🛤️'],
  ['路', '🛤️'], ['走', '🚶'], ['說', '💬'], ['開心', '😊'], ['小心', '⚠️'],
  ['看', '👀'], ['找', '🔍'], ['下課', '🏫'], ['大個子', '🧍'], ['小個子', '🧒'],
  ['數', '🔢'], ['誰', '❓'], ['分你', '🍰'], ['好多', '🎁'], ['手', '✋'],
  ['心', '❤️'], ['頭', '🙆'], ['玩', '🎈'], ['比一比', '⚖️'], ['不同', '🔀'],
];

export function storyPic(text: string): string {
  for (const [kw, pic] of STORY_PICS) {
    if (text.includes(kw)) return pic;
  }
  return '🌈';
}

/** 故事書：每頁一句、進頁自動念、左右翻頁，最後一頁撒星星。 */
export function Storybook({
  lesson,
  guidesSeen,
  onGuideSeen,
  onBack,
  onRead,
}: {
  lesson: Lesson;
  guidesSeen: Record<string, boolean>;
  onGuideSeen: (guideKey: string) => void;
  onBack: () => void;
  onRead: () => void;
}) {
  const pages = lesson.story.pages;
  const [page, setPage] = useState(0);
  const [burst, setBurst] = useState(false);
  const isLast = page === pages.length - 1;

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
          {storyPic(pages[page].text)}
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
      {page === 0 && !isLast && !guidesSeen[`story:${lesson.id}`] && (
        <GestureGuide
          guideKey={`story:${lesson.id}`}
          kind="tap"
          caption="點下一頁，聽故事"
          toSelector='[data-testid="btn-next-page"]'
          onSeen={onGuideSeen}
        />
      )}
      {burst && <StarBurst onDone={() => setBurst(false)} />}
    </main>
  );
}

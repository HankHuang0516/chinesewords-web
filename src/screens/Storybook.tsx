import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lesson } from '../data/types';
import { StoryText } from '../components/StoryText';
import { cleanStoryTitle, isLongStory, partForProgress, PHONE_STORY_CHARS, progressWithLead, storyChars } from '../story/pages';
import { StarBurst } from '../components/Stars';
import { preloadNextVoice } from '../speech/voice-library';
import { say, sayFeedback, stopSaying } from '../speech/say';
import { useSettings } from '../settings/settings';
import { MascotReaction } from '../components/MascotReaction';
import { CompanionStage } from '../components/CompanionStage';
import { playCelebrationSound } from '../fx/celebration-sound';
import { celebrate } from '../fx/celebrate';
import { Art, storyArtId } from '../art/Art';
import { IconButton, PrimaryButton, SecondaryButton } from '../ui/components';
import './clay-r2-complete.css';
import './r3-story.css';
import storyWordList from '../story/story-words.json';
import { GestureGuide } from '../components/GestureGuide';
import { phoneSideways } from '../support/phone-sideways';
import { downloadShareCard } from '../share/share-card';

/** 故事裡的詞（scripts/gen-story-words.mjs 產生）：換行時不把一個詞拆成兩行。 */
const storyWords: ReadonlySet<string> = new Set(storyWordList);

// 故事圖：每頁一張插圖，id 由課號＋故事標題＋頁碼＋句子決定（見 docs/art/manifest.json）

/** 故事書：每頁一張圖、進頁自動念、左右翻頁，最後一頁撒星星。
 *  文字一頁放不下（三年級起一頁最多 173 字）時分成幾段，「下一頁」先翻完這一頁的字，再換下一張圖。 */
export function Storybook({
  lesson,
  guidesSeen,
  onGuideSeen,
  onBack,
  onRead,
  completedView,
  onShowCompletion,
  onNextLesson,
  onHome,
  stars = 0,
}: {
  lesson: Lesson;
  guidesSeen: Record<string, boolean>;
  onGuideSeen: (guideKey: string) => void;
  onBack: () => void;
  onRead: () => void;
  completedView: boolean;
  onShowCompletion: () => void;
  onNextLesson?: () => void;
  onHome: () => void;
  stars?: number;
}) {
  const pages = lesson.story.pages;
  const [page, setPage] = useState(0);
  const [burst, setBurst] = useState(false);
  const [finished, setFinished] = useState(false);
  const [shareImg, setShareImg] = useState('');
  // 這一頁的文字分幾段、看到第幾段；量好之前 count 是 0，不能先當成最後一段
  const [part, setPart] = useState(0);
  const [measured, setMeasured] = useState({ page: -1, count: 0, starts: [] as number[] });
  const parts = measured.page === page ? measured.count : 0;
  const onParts = useCallback((count: number, starts: number[]) =>
    setMeasured((m) => (m.page === page && m.count === count && m.starts.join() === starts.join() ? m : { page, count, starts })), [page]);
  // 看板 #1019：錄音念到下一段的字就自動換段；孩子自己按過翻頁就停止自動換，
  // 換頁或按喇叭重聽才重新跟著錄音走。
  const manualPart = useRef(false);
  const wasCompletedView = useRef(false);
  const startsRef = useRef<number[]>([]);
  startsRef.current = measured.page === page ? measured.starts : [];
  const followRecording = useCallback((progress: number, durationSec?: number) => {
    if (manualPart.current) return;
    // 看板 #1515：固定提早 0.3 秒換段（照錄音實際秒數換算，不是比例）。
    const target = partForProgress(startsRef.current, progressWithLead(progress, durationSec));
    setPart((cur) => (target > cur ? target : cur));
  }, []);
  const shownPart = parts ? Math.min(part, parts - 1) : 0;
  const lastPage = page === pages.length - 1;
  /** 整本看到最後一段了 */
  const isLast = lastPage && parts > 0 && shownPart === parts - 1;
  const long = isLongStory(pages[page].text);
  const arrived = completedView && page === 0 && pages.length > 1;
  const { voice } = useSettings();
  // 看板 #1515：唸到一半才關聲音，say() 不會回呼，完成畫面照樣出現、不卡住。
  useEffect(() => { if (!voice) setFinished(true); }, [voice]);

  useEffect(() => {
    const stopStory = () => {
      if (!phoneSideways() && !document.querySelector('dialog.orientation-notice[open]')) stopSaying();
    };
    const returningFromCompletion = wasCompletedView.current && !completedView;
    wasCompletedView.current = completedView;
    if (completedView) return stopStory;
    // 從獎盃頁回故事書：已經唸完過，完成鈕直接在，不重播整頁等它。
    if (returningFromCompletion) { setFinished(true); return stopStory; }
    // 一頁一段錄音：翻同一頁的下一段時繼續念，不重頭來
    manualPart.current = false;
    setFinished(false);
    // 開聲音只等 say() 完成回呼；autoplay 被擋走 onBlocked 另外回呼（不冒充念完），
    // 關聲音 say() 直接回呼，不用計時繞過。
    say(pages[page].text, () => { setFinished(true); if (lastPage) sayFeedback('complete', '這一課完成了，你好棒！'); }, followRecording, () => setFinished(true));
    if (pages[page + 1]) void preloadNextVoice(pages[page + 1].text);
    return stopStory;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, completedView]);

  useEffect(() => {
    if (completedView || !isLast || !finished) return;
    setBurst(true);
    celebrate('finish');
    onRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLast, completedView, finished]);

  const goPage = (n: number, atEnd = false) => {
    manualPart.current = true;
    stopSaying();
    setPage(Math.max(0, Math.min(pages.length - 1, n)));
    setPart(atEnd ? Number.MAX_SAFE_INTEGER : 0);
  };
  const next = () => { manualPart.current = true; return shownPart + 1 < parts ? setPart(shownPart + 1) : goPage(page + 1); };
  const prev = () => { manualPart.current = true; return shownPart > 0 ? setPart(shownPart - 1) : goPage(page - 1, true); };

  if (completedView) return (
    <main className="screen course-finished clay-r2-complete" data-testid="course-finished">
      <header className="topbar">
        <IconButton className="round-btn r2-complete-back" aria-label="回故事書" onClick={() => {
          if (arrived) goPage(pages.length - 1, true);
          onBack();
        }}><Art id="ui/stage-skins/complete-back" decorative /></IconButton>
        <Art id="ui/stage-skins/complete-title" className="r2-complete-title" decorative />
        <h1><span>這一課完成了！</span></h1>
      </header>
      <div className="complete-companions"><CompanionStage roles={['teacher', 'xiaoya', 'xiaocheng']} category="correct" testId="complete-companions" /></div>
      <div className="course-award">
        <Art id="ui/stage-skins/complete-kids" className="r2-complete-kids r2-complete-boy" decorative />
        <Art id="ui/stage-skins/complete-kids" className="r2-complete-kids r2-complete-girl" decorative />
        <Art id="ui/stage-skins/course-trophy" className="course-trophy" alt="金色星星獎盃" />
        <MascotReaction reaction="cheer" />
      </div>
      <div className="course-share">
        <PrimaryButton className="big-btn big-btn-primary" data-testid="btn-share-card" onClick={() => setShareImg(downloadShareCard({ lessonId: lesson.id, title: lesson.title, stars }))}>成果分享圖</PrimaryButton>
        {shareImg && <img style={{ maxWidth: "min(320px, 90vw)", height: "auto", display: "block", margin: "12px auto" }} data-testid="share-card-preview" alt={`「${lesson.title}」成果分享圖`} src={shareImg} />}
      </div>
      <footer className="course-award-actions">
        {onNextLesson && <button type="button" className="round-btn next-btn r2-complete-next" data-ui="next-btn" aria-label="下一課" onClick={onNextLesson}><Art id="ui/stage-skins/stroke-next" decorative /></button>}
        <IconButton className="round-btn r2-complete-home" aria-label="回首頁" onClick={onHome}><Art id="ui/stage-skins/complete-home" decorative /></IconButton>
      </footer>
    </main>
  );
  return (
    <main className="screen flow-screen story-screen clay-practice clay-story clay-r3-story" data-last-page={lastPage || undefined} data-long={long || undefined}
      data-fit={lastPage || storyChars(pages[page].text) > PHONE_STORY_CHARS || undefined}
      data-short={storyChars(pages[page].text) <= 12 || undefined}>
      <header className="topbar">
        <IconButton className="round-btn" aria-label="回地圖" onClick={onBack}>
          <Art id="ui/stage-skins/back" decorative />
        </IconButton>
        <h1 className="r3-story-visually-hidden">《{cleanStoryTitle(lesson.story.title)}》</h1>
        <IconButton className="round-btn clay-story-say" aria-label="朗讀本頁" onClick={() => { manualPart.current = false; setPart(0); stopSaying(); say(pages[page].text, () => setFinished(true), followRecording, () => setFinished(true)); }}>
          <Art id="ui/stage-skins/story-say" decorative />
        </IconButton>
      </header>

      <div className="story-reading-area">
        <section className="story-body" data-testid="story-page" data-page={page} data-part={shownPart} data-parts={parts || undefined}>
          <div className="emoji-pic story-pic">
            <Art key={page} missingText="插圖準備中" id={storyArtId(lesson.id, lesson.story.title, page, pages[page].text)} alt={`故事《${cleanStoryTitle(lesson.story.title)}》第${page + 1}頁：${pages[page].text}`} />
          </div>
          <StoryText key={page} ruby={pages[page].ruby} words={storyWords} part={shownPart} onParts={onParts} />
          <IconButton className="round-btn r3-story-turn r3-story-prev" aria-label="上一頁"
            data-testid="btn-prev-page" disabled={page === 0 && shownPart === 0} onClick={prev}>
            <Art id="ui/stage-skins/story-prev" decorative />
            <span className="r4-story-turn-label">上一頁</span>
          </IconButton>
          {!isLast && (
            <IconButton className="round-btn r3-story-turn r3-story-next" aria-label="下一頁"
              data-testid="btn-next-page" onClick={next}>
              <Art id="ui/stage-skins/story-next" decorative />
              <span className="r4-story-turn-label">下一頁</span>
            </IconButton>
          )}
          <span className="story-page-no" aria-label={`第 ${page + 1} 頁，共 ${pages.length} 頁${parts > 1 ? `；這一頁的第 ${shownPart + 1} 段，共 ${parts} 段` : ''}`}>
            {page + 1}／{pages.length}
            {parts > 1 && <span className="story-parts" aria-hidden>
              {Array.from({ length: parts }, (_, i) => <i key={i} data-on={i === shownPart || undefined} />)}
            </span>}
          </span>
        </section>
      </div>
      <Art id="ui/stage-skins/story-sleeping-basket" className="r3-story-sleeping" decorative />

      <footer className="story-footer r3-story-finish">
        {isLast && (<>
            {finished && (<>
            <p className="story-done" data-testid="story-done" role="status">
              <Art id="ui/party" alt="慶祝彩帶" decorative /> {lesson.lesson === 0 ? '首課' : `第 ${lesson.lesson} 課`}完成！
            </p>
            <PrimaryButton className="big-btn big-btn-primary" data-testid="btn-course-complete" onClick={() => { playCelebrationSound(); onShowCompletion(); }}>看看獎盃</PrimaryButton>
            </>)}
            <SecondaryButton className="big-btn" data-testid="btn-back-map" onClick={onBack}>
              回地圖 <Art id="ui/map" alt="地圖" decorative />
            </SecondaryButton>
          </>
        )}
      </footer>
      {page === 0 && shownPart === 0 && !isLast && !completedView && !guidesSeen[`story:${lesson.id}`] && (
        <GestureGuide
          guideKey={`story:${lesson.id}`}
          kind="tap"
          caption="點下一頁，聽故事"
          toSelector='[data-testid="btn-next-page"]'
          captionAbove='[data-testid="story-page"]'
          onSeen={onGuideSeen}
        />
      )}
      {burst && <StarBurst onDone={() => setBurst(false)} />}
    </main>
  );
}

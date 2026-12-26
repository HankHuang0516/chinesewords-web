import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isClayLesson } from '../appInfo';
import type { Lesson } from '../data/types';
import { Ruby } from '../components/Ruby';
import { TileBoard, seededShuffle, type Tile } from '../components/TileBoard';
import { ClayPanel } from '../components/ClayPanel';
import { Hearts } from '../components/Hearts';
import { StarBurst } from '../components/Stars';
import { starsForHearts } from '../progress/progress';
import { say, sayFeedback, sayRestLine, stopSaying } from '../speech/say';
import { usePromptSpeech } from '../speech/usePromptSpeech';
import { celebrate, centerOf } from '../fx/celebrate';
import { Art, ScreenBg, ArtStars, lessonArtId } from '../art/Art';
import { YuanyuanFigure } from '../components/YuanyuanFigure';

const OUT_OF_HEARTS = '心用完了，沒關係！再挑戰一次';

export interface QuizResult {
  stars: number;
  mistakes: { itemIndex: number; chose: string }[];
}

/** 小測驗：每段 5 題看圖填空、5 顆心、答錯碎心彈回、答對念整句。 */
// 看板 #998 代表詞（現有 37 組，Mac 定案）：放錯念「這個是X的Y，再試試看」整句錄音。
const REPRESENTATIVE: Record<string, string> = {
  'ㄅ': '爸爸', 'ㄆ': '蘋果', 'ㄇ': '媽媽', 'ㄈ': '飛機', 'ㄉ': '大象', 'ㄊ': '兔子',
  'ㄋ': '牛奶', 'ㄌ': '老師', 'ㄍ': '哥哥', 'ㄎ': '褲子', 'ㄏ': '喝水', 'ㄐ': '小雞',
  'ㄑ': '氣球', 'ㄒ': '西瓜', 'ㄓ': '蜘蛛', 'ㄔ': '火車', 'ㄕ': '獅子', 'ㄖ': '日曆',
  'ㄗ': '紫色', 'ㄘ': '草莓', 'ㄙ': '雨傘', 'ㄧ': '衣服', 'ㄨ': '烏龜', 'ㄩ': '魚',
  'ㄚ': '鴨子', 'ㄛ': '波浪', 'ㄜ': '白鵝', 'ㄝ': '葉子', 'ㄞ': '愛心', 'ㄟ': '杯子',
  'ㄠ': '小貓', 'ㄡ': '小狗', 'ㄢ': '蛋糕', 'ㄣ': '大門', 'ㄤ': '糖果', 'ㄥ': '電燈', 'ㄦ': '耳朵',
};

export function Quiz({
  lesson,
  quizIndex,
  onBack,
  onFinish,
  onNext,
}: {
  lesson: Lesson;
  quizIndex: number;
  onBack: () => void;
  onFinish: (result: QuizResult) => void;
  /** 下一站（地圖站點順序）；null＝最後一站或未解鎖，右鈕明寫回地圖。 */
  onNext?: (() => void) | null;
}) {
  const quiz = lesson.quizzes[quizIndex];
  const [itemIdx, setItemIdx] = useState(0);
  const [hearts, setHearts] = useState(5);
  const heartsRef = useRef(5);
  const retryRef = useRef<HTMLButtonElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<'answer' | 'correct' | 'finished' | 'exhausted'>('answer');
  const [wrongArtwork, setWrongArtwork] = useState(false);
  const [burst, setBurst] = useState(false);
  const mistakesRef = useRef<{ itemIndex: number; chose: string }[]>([]);
  const finishedRef = useRef(false);
  // Result controls can overlap before React removes the old buttons.
  const resultActionOpen = useRef(false);
  const [demo, setDemo] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const demoStart = useRef<ReturnType<typeof setTimeout> | null>(null);
  const demoEnd = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelDemoTimers = useCallback(() => {
    if (demoStart.current !== null) clearTimeout(demoStart.current);
    if (demoEnd.current !== null) clearTimeout(demoEnd.current);
    demoStart.current = null;
    demoEnd.current = null;
  }, []);
  const dismissDemo = () => {
    cancelDemoTimers();
    setDemo(null);
  };

  const item = quiz?.items[itemIdx];
  // Pause at the blank without telling the child which tile to pick.
  const listen = Boolean(item?.say); // 注音關卡：聽音選符號，沒有句子
  const prompt = item ? item.say ?? item.ruby.map((r, i) => i === item.blank ? '，空格，' : r.c).join('') : '';
  const cancelPendingPrompt = usePromptSpeech(`${lesson.id}/${quizIndex}/${attempt}/${itemIdx}`, phase === 'exhausted' ? '' : prompt, true);
  useEffect(() => {
    if (phase === 'exhausted') {
      retryRef.current?.focus({ preventScroll: true });
      sayRestLine(OUT_OF_HEARTS);
    }
  }, [phase]);

  const tiles: Tile[] = useMemo(() => {
    if (!item) return [];
    const zhuyinOf = (c: string) =>
      item.ruby.find((r) => r.c === c)?.z ??
      lesson.chars.find((ch) => ch.char === c)?.zhuyin ??
      null;
    const opts = seededShuffle(item.options, `quiz-${lesson.id}-${quizIndex}-${itemIdx}`);
    return opts.map((c, i) => ({
      id: `q-${itemIdx}-${i}-${c}`,
      item: { c, z: zhuyinOf(c) },
      rotate: 0,
    }));
  }, [item, lesson, quizIndex, itemIdx]);

  // 第一題手指示範：假字卡從字卡區滑到空格再消失，不洩漏答案
  useEffect(() => {
    if (itemIdx !== 0 || phase !== 'answer') return;
    demoStart.current = setTimeout(() => {
      demoStart.current = null;
      const slot = document.querySelector('[data-testid="slot"]')?.getBoundingClientRect();
      const tray = document.querySelector('.tray')?.getBoundingClientRect();
      if (!slot || !tray) return;
      const x = tray.left + tray.width / 2;
      const y = tray.top + tray.height / 2;
      setDemo({
        x,
        y,
        dx: slot.left + slot.width / 2 - x,
        dy: slot.top + slot.height / 2 - y,
      });
      demoEnd.current = setTimeout(() => {
        demoEnd.current = null;
        setDemo(null);
      }, 1700);
    }, 450);
    return cancelDemoTimers;
  }, [itemIdx, phase, cancelDemoTimers]);

  if (!quiz || !item) {
    return (
      <main className="screen center-screen">
        <p className="big-message">找不到這個測驗</p>
        <button type="button" className="big-btn" onClick={onBack}>
          回地圖
        </button>
      </main>
    );
  }

  const stars = starsForHearts(hearts);
  const clay = isClayLesson(lesson.id);

  const handleWrong = (chose: string) => {
    if (heartsRef.current <= 0) return true;
    cancelPendingPrompt();
    setWrongArtwork(true);
    mistakesRef.current = [...mistakesRef.current, { itemIndex: itemIdx, chose }];
    const remaining = --heartsRef.current;
    setHearts(remaining);
    if (remaining === 0) {
      dismissDemo();
      setPhase('exhausted');
      finishedRef.current = true;
      resultActionOpen.current = true;
      onFinish({ stars: 0, mistakes: mistakesRef.current });
    } else {
      const word = REPRESENTATIVE[chose];
      if (word) say(`這個是${word}的${chose}，再試試看`);
      else sayFeedback('wrong', listen ? '再聽一次，想一想' : '再看一看圖，想一想');
    }
    return true;
  };

  const retry = () => {
    if (!resultActionOpen.current) return;
    resultActionOpen.current = false;
    stopSaying();
    window.scrollTo(0, 0);
    heartsRef.current = 5;
    mistakesRef.current = [];
    finishedRef.current = false;
    dismissDemo();
    setBurst(false);
    setWrongArtwork(false);
    setItemIdx(0);
    setHearts(5);
    setAttempt((n) => n + 1);
    setPhase('answer');
  };

  const leaveResult = (leave: () => void) => {
    if (!resultActionOpen.current) return;
    resultActionOpen.current = false;
    leave();
  };

  const handleCorrect = () => {
    if (heartsRef.current <= 0) return;
    cancelPendingPrompt();
    setWrongArtwork(false);
    setPhase('correct');
    setBurst(true);
    celebrate('correct', centerOf(document.querySelector('[data-testid="slot"]')));
    sayFeedback('correct', `答對了！${item.sentence}`);
  };

  const next = () => {
    if (phase !== 'correct') return;
    stopSaying();
    window.scrollTo(0, 0);
    if (itemIdx + 1 < quiz.items.length) {
      setItemIdx(itemIdx + 1);
      setPhase('answer');
    } else {
      setPhase('finished');
      setBurst(true);
      celebrate('finish');
      sayFeedback('complete', `測驗做完了，得到 ${stars} 顆星星！`);
      if (!finishedRef.current) {
        finishedRef.current = true;
        resultActionOpen.current = true;
        onFinish({ stars, mistakes: mistakesRef.current });
      }
    }
  };

  return (
    <main className={`screen flow-screen quiz-screen${clay ? ' clay-practice clay-quiz' : ''}`} onPointerDown={dismissDemo}>
      <ScreenBg screen={phase === 'finished' ? 'quiz-result' : phase === 'correct' ? 'quiz-correct' : wrongArtwork ? 'quiz-wrong' : 'quiz'} />
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回地圖" onClick={phase === 'finished' || phase === 'exhausted' ? () => leaveResult(onBack) : onBack}>
          <Art id={clay ? "ui/stage-skins/back" : "ui/arrow-left"} alt="左箭頭" decorative />
        </button>
        <h1 className="map-title"><Art id="ui/balloon" alt="氣球" decorative /> 小測驗</h1>
        <Hearts left={hearts} />
      </header>

      {phase === 'exhausted' ? (
        <ClayPanel titleId="quiz-exhausted-title" testId="quiz-exhausted">
          <Art id="ui/stage-skins/map-mascot" className="clay-panel-mascot" decorative />
          <h2 id="quiz-exhausted-title" role="status">{OUT_OF_HEARTS}</h2>
          <div className="clay-panel-actions">
            <button ref={retryRef} type="button" className="big-btn big-btn-primary" onClick={retry}>再挑戰一次</button>
            <button type="button" className="big-btn" onClick={() => leaveResult(onBack)}>回地圖</button>
          </div>
        </ClayPanel>
      ) : phase !== 'finished' ? (
        <section className="quiz-body">
          <p className="quiz-progress" data-testid="quiz-progress">
            {clay && <span className="clay-quiz-track" aria-hidden="true">{quiz.items.map((_, i) =>
              <Art key={i} id={`ui/stage-skins/quiz-dot-${i <= itemIdx ? 'done' : 'todo'}`} decorative />
            )}</span>}
            <span>第 {itemIdx + 1} 題／共 {quiz.items.length} 題</span>
          </p>
          <div className="quiz-sentence" aria-label={`句子：${item.sentence}，空格要填哪個字`}>
            <TileBoard
              key={`quiz-${attempt}-${itemIdx}`}
              slots={[item.ruby[item.blank]]}
              tiles={tiles}
              slotSize={84}
              onWrong={handleWrong}
              onComplete={handleCorrect}
              beforeSlots={item.ruby
                .slice(0, item.blank)
                .map((r, i) => <Ruby key={`b${i}`} item={r} size={56} />)}
              afterSlots={item.ruby
                .slice(item.blank + 1)
                .map((r, i) => <Ruby key={`a${i}`} item={r} size={56} />)}
              middle={listen && !item.art ? (
                <button type="button" className="big-btn quiz-listen" data-testid="quiz-listen" onClick={() => { cancelPendingPrompt(); say(prompt); }}>
                  <Art id="ui/speaker" decorative /> 再聽一次
                </button>
              ) : (
                <div className="emoji-pic quiz-pic" data-testid="quiz-pic">
                  <Art missingText={clay ? "插圖準備中" : undefined} id={lessonArtId(lesson.id, item.art)} alt={item.art} />
                </div>
              )}
            />
          </div>
          <div className="quiz-correct">
            {phase === 'correct' ? (
              <p className="quiz-correct-text" role="status"><YuanyuanFigure size={64} action="celebrate" /> 答對了！</p>
            ) : (
              <p className="build-prompt">{listen ? '聽聲音，點一下或拖進空格' : '看圖，點一下或拖進空格'} <button type="button" className="chip-btn" onClick={() => { cancelPendingPrompt(); say(prompt); }}><Art id="ui/speaker" decorative /> 點我聽</button></p>
            )}
            <button type="button" className="big-btn big-btn-primary next-btn" data-testid="btn-next" disabled={phase !== 'correct'} onClick={next}>
              {itemIdx + 1 < quiz.items.length ? (<>下一題 <Art id={clay ? "ui/stage-skins/quiz-next" : "ui/arrow-right"} alt="右箭頭" decorative /></>) : (<>看星星 <Art id="ui/star" alt="金色星星" decorative /></>)}
            </button>
          </div>
        </section>
      ) : (
        <section className="quiz-body quiz-finished" data-testid="quiz-finished">
          <YuanyuanFigure size={104} action="celebrate" />
          <p className="big-message">這一關完成了！</p>
          <div className="quiz-stars" data-testid="quiz-stars" data-stars={stars} aria-label={`得到 ${stars} 顆星`}>
            <ArtStars count={stars} empty={3 - stars} />
          </div>
          <Hearts left={hearts} />
          {/* 看板 #985：完成畫面左重做、右下一關，首屏不用滑；回地圖退左上返回。 */}
          <div className="quiz-finished-actions">
            <button type="button" className="big-btn" data-testid="btn-retry" onClick={retry}>
              再玩一次
            </button>
            {onNext ? (
              <button type="button" className="big-btn big-btn-primary next-btn" data-testid="btn-next-level" onClick={() => leaveResult(onNext)}>
                去看圖卡 <Art id={clay ? "ui/stage-skins/quiz-next" : "ui/arrow-right"} alt="右箭頭" decorative />
              </button>
            ) : (
              <button type="button" className="big-btn big-btn-primary next-btn" data-testid="btn-back-map" onClick={() => leaveResult(onBack)}>
                回地圖 <Art id="ui/map" alt="地圖" decorative />
              </button>
            )}
          </div>
          {!onNext && <p className="finished-last-note">這是最後一關了，回地圖選下一課。</p>}
        </section>
      )}
      {demo && phase === 'answer' && (
        <div
          className="quiz-demo"
          data-testid="quiz-demo"
          aria-hidden
          style={
            {
              left: demo.x,
              top: demo.y,
              '--dx': `${demo.dx}px`,
              '--dy': `${demo.dy}px`,
            } as React.CSSProperties
          }
        >
          <span className="quiz-demo-card">？</span>
          <span className="quiz-demo-finger"><Art id="ui/finger-up" alt="手指往上指" decorative /></span>
        </div>
      )}
      {burst && <StarBurst onDone={() => setBurst(false)} />}
    </main>
  );
}

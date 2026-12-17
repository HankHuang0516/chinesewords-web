import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lesson } from '../data/types';
import { Ruby } from '../components/Ruby';
import { TileBoard, seededShuffle, type Tile } from '../components/TileBoard';
import { ClayPanel } from '../components/ClayPanel';
import { Hearts } from '../components/Hearts';
import { StarBurst } from '../components/Stars';
import { starsForHearts } from '../progress/progress';
import { SPOKEN_PAUSE, say, sayFeedback, stopSaying } from '../speech/say';
import { usePromptSpeech } from '../speech/usePromptSpeech';
import { MascotReaction } from '../components/MascotReaction';
import { playCelebrationSound } from '../fx/celebration-sound';
import { celebrate, centerOf } from '../fx/celebrate';
import { Art, ScreenBg, ArtStars, lessonArtId } from '../art/Art';

import './clay-r2-quiz.css';
import './r3-quiz.css';

const OUT_OF_HEARTS = '心用完了，沒關係！再挑戰一次';

export interface QuizResult {
  stars: number;
  mistakes: { itemIndex: number; chose: string }[];
}

/** 小測驗：每段 5 題看圖填空、5 顆心、答錯碎心彈回、答對念整句。 */
export function Quiz({
  lesson,
  quizIndex,
  onBack,
  setInProgress,
  onFinish,
}: {
  lesson: Lesson;
  quizIndex: number;
  onBack: () => void;
  setInProgress?: (value: boolean) => void;
  onFinish: (result: QuizResult) => void;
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
  const [demo, setDemo] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);

  const item = quiz?.items[itemIdx];
  // Pause at the blank without telling the child which tile to pick.
  const prompt = item ? item.ruby.map((r, i) => i === item.blank ? SPOKEN_PAUSE : r.c).join('') : '';
  usePromptSpeech(`${lesson.id}/${quizIndex}/${attempt}/${itemIdx}`, phase === 'exhausted' ? '' : prompt);
  useEffect(() => () => setInProgress?.(false), []);
  useEffect(() => {
    if (phase === 'exhausted') {
      retryRef.current?.focus({ preventScroll: true });
      say(OUT_OF_HEARTS);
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
    const t = setTimeout(() => {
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
      setTimeout(() => setDemo(null), 1700);
    }, 450);
    return () => clearTimeout(t);
  }, [itemIdx, phase]);

  if (!quiz || !item) {
    return (
      <main className="screen center-screen">
        <p className="big-message">找不到這個測驗</p>
        <button type="button" className="big-btn" data-ui="secondary-btn" onClick={onBack}>
          回地圖
        </button>
      </main>
    );
  }

  const stars = starsForHearts(hearts);
  const clay = true;

  const handleWrong = (chose: string) => {
    if (heartsRef.current <= 0) return true;
    setWrongArtwork(true);
    mistakesRef.current = [...mistakesRef.current, { itemIndex: itemIdx, chose }];
    const remaining = --heartsRef.current;
    setHearts(remaining);
    setInProgress?.(remaining > 0);
    if (remaining === 0) {
      setDemo(null);
      setPhase('exhausted');
      finishedRef.current = true;
      onFinish({ stars: 0, mistakes: mistakesRef.current });
    } else {
      sayFeedback('wrong');
    }
    return true;
  };

  const retry = () => {
    stopSaying();
    window.scrollTo(0, 0);
    heartsRef.current = 5;
    mistakesRef.current = [];
    finishedRef.current = false;
    setDemo(null);
    setBurst(false);
    setWrongArtwork(false);
    setItemIdx(0);
    setHearts(5);
    setInProgress?.(false);
    setAttempt((n) => n + 1);
    setPhase('answer');
  };

  const handleCorrect = () => {
    if (heartsRef.current <= 0) return;
    setWrongArtwork(false);
    setPhase('correct');
    setInProgress?.(true);
    setBurst(true);
    celebrate('correct', centerOf(document.querySelector('[data-testid="slot"]')));
    sayFeedback('correct', item.sentence);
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
      setInProgress?.(false);
      setBurst(true);
      playCelebrationSound();
      celebrate('finish');
      sayFeedback('complete', `測驗做完了，得到 ${stars} 顆星！`);
      if (!finishedRef.current) {
        finishedRef.current = true;
        onFinish({ stars, mistakes: mistakesRef.current });
      }
    }
  };

  return (
    <main className={`screen flow-screen quiz-screen${clay ? ' clay-practice clay-quiz clay-r2-quiz' : ''}${phase === 'finished' ? ' clay-r2-quiz-finished' : ''}`} onPointerDown={() => setDemo(null)}>
      <ScreenBg screen={phase === 'finished' ? 'quiz-result' : phase === 'correct' ? 'quiz-correct' : wrongArtwork ? 'quiz-wrong' : 'quiz'} />
      <header className="topbar">
        <button type="button" className="round-btn" data-ui="icon-btn" aria-label="回地圖" onClick={onBack}>
          <Art id={clay ? "ui/stage-skins/back" : "ui/arrow-left"} alt="左箭頭" decorative />
        </button>
        {phase !== "finished" && <>
          <h1 className="map-title"><Art id="ui/balloon" alt="氣球" decorative /> 小測驗</h1>
          <Hearts left={hearts} />
        </>}
      </header>

      {phase === 'exhausted' ? (
        <ClayPanel titleId="quiz-exhausted-title" testId="quiz-exhausted">
          <div className="quiz-comfort-mascot"><MascotReaction reaction="comfort" /></div>
          <h2 id="quiz-exhausted-title" role="status">{OUT_OF_HEARTS}</h2>
          <div className="clay-panel-actions">
            <button ref={retryRef} type="button" className="big-btn big-btn-primary" data-ui="primary-btn" onClick={retry}>再挑戰一次</button>
            <button type="button" className="big-btn" data-ui="secondary-btn" onClick={onBack}>回地圖</button>
          </div>
        </ClayPanel>
      ) : phase !== 'finished' ? (
        <section className="quiz-body">
          <p className="quiz-progress" data-testid="quiz-progress">
            {clay && <span className="clay-quiz-track" aria-hidden="true">{quiz.items.map((_, i) =>
              <Art key={i} id={`ui/stage-skins/quiz-dot-${i <= itemIdx ? 'done' : 'todo'}`} decorative />
            )}</span>}
            <span className="quiz-question-count">第 {itemIdx + 1} 題／共 {quiz.items.length} 題</span>
          </p>
          <div className={`quiz-sentence${phase === 'correct' ? ' r2-quiz-correct' : ''}`} data-long-prompt={item.ruby.length > 6} aria-label={`句子：${item.sentence}，空格要填哪個字`}>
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
              middle={
                phase === 'correct'
                  ? <div className="quiz-picture-celebration" data-testid="quiz-celebration-board">
                      <Art id="ui/stage-skins/quiz-cheer-board" decorative />
                    </div>
                  : <><div className="r2-quiz-scene"><div className="emoji-pic quiz-pic" data-testid="quiz-pic">
                      <Art className="quiz-lesson-picture" missingText={clay ? "插圖準備中" : undefined} id={lessonArtId(lesson.id, item.art)} alt={item.art} />

                    </div></div>
                    <div className="r3-quiz-mascot-mobile"><Art id="ui/stage-skins/map-mascot" decorative /></div></>
              }
            />
          </div>
          <div className="quiz-correct">
            {phase === 'correct' ? (
              <div className="quiz-answer-celebration"><MascotReaction reaction="cheer" /><p className="quiz-correct-text" role="status"><Art id="ui/party" alt="慶祝彩帶" decorative /> 答對了！</p></div>
            ) : wrongArtwork ? (
              // 看板 #152 退回修：單次答錯就要有小芽 encourage 動畫，
              // 不能等心用完（exhausted）才出現。
              <div className="quiz-answer-encouragement">
                <MascotReaction reaction="comfort" />
                <p className="build-prompt quiz-answer-feedback" role="status" data-testid="quiz-answer-feedback">
                  差一點，再想想看！
                </p>
              </div>
            ) : (
              <p className="build-prompt" role="status">
                看圖，把對的字拖進空格
              </p>
            )}
            <div className="quiz-actions">
              <div className="r2-quiz-mascot"><Art id="ui/stage-skins/map-mascot" decorative /></div>
              <button type="button" className="chip-btn" data-ui="chip" data-testid="btn-say" onClick={() => say(prompt)}><Art id="ui/speaker" decorative /> 點我聽</button>
              <button type="button" className="big-btn big-btn-primary next-btn r1-orange-next" aria-label={itemIdx + 1 < quiz.items.length ? "下一題" : "看星星"} data-testid="btn-next" disabled={phase !== 'correct'} onClick={next}>
                <Art id="ui/stage-skins/practice-next" decorative />
                <span className="r1-next-label">{itemIdx + 1 < quiz.items.length ? '下一題' : '看星星'}</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="quiz-body quiz-finished" data-testid="quiz-finished">
          <h1 className="big-message">測驗做完了！</h1>
          <div className="quiz-result-platform" data-testid="quiz-podium">
            <div className="quiz-stars" data-testid="quiz-stars" data-stars={stars} aria-label={`得到 ${stars} 顆星`}>
              <ArtStars count={stars} empty={3 - stars} />
            </div>
            <div className="quiz-podium-base">
              <Art id="ui/stage-skins/quiz-podium" decorative />
              <div className="quiz-finished-hearts"><Hearts left={hearts} /></div>
            </div>
          </div>
          <div className="quiz-result-mascot"><Art id="ui/stage-skins/map-mascot" decorative /><Art id="ui/stage-skins/map-kids" className="r1-result-kids" decorative /></div>
          <div className="quiz-result-controls">
          <button
            type="button"
            className="big-btn big-btn-primary next-btn"
            data-testid="btn-back-map"
            onClick={onBack}
          >
            <Art id="ui/stage-skins/back" decorative /><span>回地圖</span>
          </button>
            <button className="big-btn big-btn-primary next-btn" type="button" onClick={retry}>
              <Art id="ui/stage-skins/quiz-result-replay-r2" decorative /><span>再玩一次</span>
            </button>
          </div>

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



import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Lesson, RubyChar } from '../data/types';
import { Ruby } from '../components/Ruby';
import { TileBoard, seededShuffle, type Tile } from '../components/TileBoard';
import { promptBreaks, promptLines, promptRowSizes, promptWideLines } from '../components/promptRows';
import { ClayPanel } from '../components/ClayPanel';
import { Hearts } from '../components/Hearts';
import { StarBurst } from '../components/Stars';
import { starsForHearts } from '../progress/progress';
import { SPOKEN_PAUSE, say, sayFeedback, sayWrongCard, stopSaying } from '../speech/say';
import { usePromptSpeech } from '../speech/usePromptSpeech';
import { usePreloadWrongCards, wrongCardTarget } from '../speech/wrong-cards';
import { MascotReaction } from '../components/MascotReaction';
import { playCelebrationSound } from '../fx/celebration-sound';
import { celebrate, centerOf } from '../fx/celebrate';
import { Art, ScreenBg, ArtStars, lessonArtId } from '../art/Art';
import { PrimaryButton, SecondaryButton } from '../ui/components';
import { GestureGuide } from '../components/GestureGuide';
import { quizItemKey, quizPlayOrder } from '../progress/quiz-mistakes';

import './clay-r2-quiz.css';
import './r3-quiz.css';

const OUT_OF_HEARTS = '心用完了，沒關係！再挑戰一次';

// 看板 #982：按「下一關」離開後按返回，要回到完成畫面（上一動）而不是重開測驗。
// 模組層暫存完成狀態；重做／回地圖時清掉，從地圖重新進測驗不受影響。
let pendingReturn: { key: string; hearts: number } | null = null;

// 地圖主動開始一輪，不是返回上一次完成。
export function clearQuizReturn() { pendingReturn = null; }

export interface QuizResult {
  stars: number;
  /** itemIndex 是教材順序的位置，item 是題目內容（quizItemKey） */
  mistakes: { itemIndex: number; item: string; chose: string }[];
}

/** 題目字數分四級，各種螢幕照這個決定字和圖要縮多少（樣式在 r3-quiz.css 最後）：
 * s 一行、m 兩行；l、xl 用大字會排到三行以上，把「下一題」擠出畫面。最長的題目 23 個字。
 * 看板 #1032：剛好 6 字在手機也排兩行（空格較寬），要跟 m 一樣縮題圖，
 * 不然「點我聽／下一題」被擠出 390×844 首屏。 */
export const promptSize = (length: number) =>
  length > 12 ? 'xl' : length > 10 ? 'l' : length >= 6 ? 'm' : 's';

/** 小測驗：每段 5 題看圖填空、5 顆心、答錯碎心彈回、答對念整句。 */
export function Quiz({
  lesson,
  quizIndex,
  guidesSeen,
  onGuideSeen,
  onBack,
  onNextStage,
  setInProgress,
  onFinish,
}: {
  lesson: Lesson;
  quizIndex: number;
  guidesSeen: Record<string, boolean>;
  onGuideSeen: (guideKey: string) => void;
  onBack: () => void;
  /** 看板 #982：下一關（地圖下一站）；undefined＝沒有下一關／未解鎖，完成畫面右鈕改回地圖。 */
  onNextStage?: () => void;
  setInProgress?: (value: boolean) => void;
  onFinish: (result: QuizResult) => void;
}) {
  const quiz = lesson.quizzes[quizIndex];
  const returnKey = `${lesson.id}/${quizIndex}`;
  const restored = pendingReturn?.key === returnKey ? pendingReturn : null;
  const [itemIdx, setItemIdx] = useState(0);
  const [hearts, setHearts] = useState(restored?.hearts ?? 5);
  const heartsRef = useRef(restored?.hearts ?? 5);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<'answer' | 'correct' | 'finished' | 'exhausted'>(restored ? 'finished' : 'answer');
  const [wrongArtwork, setWrongArtwork] = useState(false);
  // 看板 #906：注音默認隱藏，選錯後才慢慢浮現（照 #850 拼詞頁）。
  const [zhuyinRevealed, setZhuyinRevealed] = useState(false);
  const [burst, setBurst] = useState(false);
  const mistakesRef = useRef<QuizResult['mistakes']>([]);
  const finishedRef = useRef(false);
  // A restored result can be acted on, but old result handlers cannot run twice.
  const resultActionOpen = useRef(Boolean(restored));

  // #905：同一輪 exact 同題（同句同空格同答案）只留一筆；同句不同空格重排不相鄰，
  // 重做一輪第一題也不同於上一輪最後一題（arrangeNoAdjacent 的 wrap 處理）。
  const items = useMemo(
    () => quizPlayOrder(quiz?.items ?? []),
    [quiz],
  );
  const item = items[itemIdx];
  // Pause at the blank without telling the child which tile to pick.
  const prompt = item ? item.ruby.map((r, i) => i === item.blank ? SPOKEN_PAUSE : r.c).join('') : '';
  usePromptSpeech(`${lesson.id}/${quizIndex}/${attempt}/${itemIdx}`, phase === 'exhausted' || phase === 'finished' ? '' : prompt);
  useEffect(() => () => setInProgress?.(false), []);
  useEffect(() => {
    if (phase === 'exhausted') {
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
  usePreloadWrongCards(`${lesson.id}/${quizIndex}/${attempt}/${itemIdx}`, tiles.map((t) => wrongCardTarget(lesson.chars, t.item.c, t.item.z)));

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

  // Use the same blank as the visible tiles and the spoken prompt. Some
  // generated art descriptions quote the stem verbatim; mask that quote, too.
  const writtenPrompt = item.ruby.map((r, i) => i === item.blank ? '空格' : r.c).join('');
  // 句子換行的地方先算好：手機照 promptLines，平板、電腦照 promptWideLines；兩種 <br> 由 r3-quiz.css 擇一顯示
  const phoneBreaks = promptBreaks(item.ruby, item.blank, promptLines(item.ruby.length));
  const wideBreaks = promptBreaks(item.ruby, item.blank, promptWideLines(item.ruby.length));
  const rowSizes = promptRowSizes(item.ruby, item.blank, phoneBreaks);
  const lineBreak = (at: number) => <>
    {phoneBreaks.includes(at) && <br className="prompt-br-phone" />}
    {wideBreaks.includes(at) && <br className="prompt-br-wide" />}
  </>;
  const promptChar = (r: RubyChar, at: number) => (
    <Fragment key={at}>{lineBreak(at)}<Ruby item={r} size={56} hideZhuyinLabel={!zhuyinRevealed} /></Fragment>
  );
  const withoutFinalPunctuation = (text: string) => text.replace(/[。！？!?]+$/u, '');
  const quotedStem = withoutFinalPunctuation(item.sentence);
  const pictureDescription = quotedStem
    ? item.art.split(quotedStem).join(withoutFinalPunctuation(writtenPrompt))
    : item.art;

  const stars = starsForHearts(hearts);
  const clay = true;

  const handleWrong = (chose: string, _slotIndex?: number, zhuyin?: string | null) => {
    if (heartsRef.current <= 0) return true;
    setZhuyinRevealed(true);
    setWrongArtwork(true);
    mistakesRef.current = [...mistakesRef.current, { itemIndex: quiz.items.indexOf(item), item: quizItemKey(item), chose }];
    const remaining = --heartsRef.current;
    setHearts(remaining);
    setInProgress?.(remaining > 0);
    if (remaining === 0) {
      setPhase('exhausted');
      finishedRef.current = true;
      resultActionOpen.current = true;
      onFinish({ stars: 0, mistakes: mistakesRef.current });
    } else {
      // 看板 #998：邊念「這個是X，再試試看」邊動畫移回（TileBoard）。
      sayWrongCard(wrongCardTarget(lesson.chars, chose, zhuyin));
    }
    return true;
  };

  const retry = () => {
    if (!resultActionOpen.current) return;
    resultActionOpen.current = false;
    pendingReturn = null;
    stopSaying();
    window.scrollTo(0, 0);
    heartsRef.current = 5;
    mistakesRef.current = [];
    finishedRef.current = false;
    setBurst(false);
    setWrongArtwork(false);
    setZhuyinRevealed(false);
    setItemIdx(0);
    setHearts(5);
    setInProgress?.(false);
    setAttempt((n) => n + 1);
    setPhase('answer');
  };

  const leaveResult = (leave: () => void) => {
    if (!resultActionOpen.current) return;
    resultActionOpen.current = false;
    leave();
  };
  const backToMap = () => { pendingReturn = null; onBack(); };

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
    setZhuyinRevealed(false);
    stopSaying();
    window.scrollTo(0, 0);
    if (itemIdx + 1 < items.length) {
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
        resultActionOpen.current = true;
        onFinish({ stars, mistakes: mistakesRef.current });
      }
    }
  };

  return (
    <main className={`screen flow-screen quiz-screen${clay ? ' clay-practice clay-quiz clay-r2-quiz' : ''}${phase === 'finished' ? ' clay-r2-quiz-finished' : ''}`}>
      <ScreenBg screen={phase === 'finished' ? 'quiz-result' : phase === 'correct' ? 'quiz-correct' : wrongArtwork ? 'quiz-wrong' : 'quiz'} />
      <header className="topbar">
        <button type="button" className="round-btn" data-ui="icon-btn" aria-label="回地圖" onClick={phase === 'finished' || phase === 'exhausted' ? () => leaveResult(backToMap) : backToMap}>
          <Art id={clay ? "ui/stage-skins/back" : "ui/arrow-left"} alt="左箭頭" decorative />
        </button>
        {phase !== "finished" && <>
          <h1 className="map-title"><Art id="ui/balloon" alt="氣球" decorative /> 小測驗</h1>
          <Hearts left={hearts} />
        </>}
      </header>

      {phase === 'exhausted' ? (
        <ClayPanel titleId="quiz-exhausted-title" testId="quiz-exhausted" onDismissOutside={() => leaveResult(backToMap)}>
          <div className="quiz-comfort-mascot"><MascotReaction reaction="comfort" /></div>
          <h2 id="quiz-exhausted-title" role="status">{OUT_OF_HEARTS}</h2>
          <div className="clay-panel-actions">
            <PrimaryButton autoFocus className="big-btn big-btn-primary" onClick={retry}>再挑戰一次</PrimaryButton>
            <SecondaryButton className="big-btn" onClick={() => leaveResult(backToMap)}>回地圖</SecondaryButton>
          </div>
        </ClayPanel>
      ) : phase !== 'finished' ? (
        <section className="quiz-body">
          <p className="quiz-progress" data-testid="quiz-progress">
            {clay && <span className="clay-quiz-track" aria-hidden="true">{items.map((_, i) =>
              <Art key={i} id={`ui/stage-skins/quiz-dot-${i <= itemIdx ? 'done' : 'todo'}`} decorative />
            )}</span>}
            <span className="quiz-question-count">第 {itemIdx + 1} 題／共 {items.length} 題</span>
          </p>
          <div className={`quiz-sentence ${zhuyinRevealed ? 'zhuyin-revealed' : 'zhuyin-hidden'}${phase === 'correct' ? ' r2-quiz-correct' : ''}`} data-long-prompt={item.ruby.length >= 6} data-prompt-size={promptSize(item.ruby.length)} data-lines={promptLines(item.ruby.length)}
            style={{ '--row-count': item.ruby.length - 1, '--row-blank': rowSizes.withBlank, '--row-plain': rowSizes.others } as CSSProperties} role="group" aria-label={phase === 'correct' ? `句子：${item.sentence}` : `句子：${writtenPrompt}，空格要填哪個字`}>
            <TileBoard
              key={`quiz-${attempt}-${itemIdx}`}
              slots={[item.ruby[item.blank]]}
              tiles={tiles}
              slotSize={84}
              onWrong={handleWrong}
              onComplete={handleCorrect}
              hideZhuyinLabel={!zhuyinRevealed}
              beforeSlots={<>{item.ruby.slice(0, item.blank).map((r, i) => promptChar(r, i))}{lineBreak(item.blank)}</>}
              afterSlots={item.ruby.slice(item.blank + 1).map((r, i) => promptChar(r, item.blank + 1 + i))}
              middle={
                phase === 'correct'
                  ? <div className="quiz-picture-celebration" data-testid="quiz-celebration-board">
                      <Art id="ui/stage-skins/quiz-cheer-board" decorative />
                    </div>
                  : <><div className="r2-quiz-scene"><div className="emoji-pic quiz-pic" data-testid="quiz-pic">
                      <Art className="quiz-lesson-picture" missingText={clay ? "插圖準備中" : undefined} id={lessonArtId(lesson.id, item.art)} alt={pictureDescription} />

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
                點對的字，或拖進空格
              </p>
            )}
            <div className="quiz-actions">
              <div className="r2-quiz-mascot"><Art id="ui/stage-skins/map-mascot" decorative /></div>
              <button type="button" className="chip-btn" data-ui="chip" data-testid="btn-say" onClick={() => say(prompt)}><Art id="ui/speaker" decorative /> 點我聽</button>
              <button type="button" className="big-btn big-btn-primary next-btn r1-orange-next" data-ui="next-btn" aria-label={itemIdx + 1 < items.length ? "下一題" : "看星星"} data-testid="btn-next" disabled={phase !== 'correct'} onClick={next}>
                <Art id="ui/stage-skins/practice-next" decorative />
                <span className="r1-next-label">{itemIdx + 1 < items.length ? '下一題' : '看星星'}</span>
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
          <div className="quiz-result-mascot"><Art id="ui/stage-skins/map-mascot" decorative /><Art id="ui/stage-skins/map-kids-full" className="r1-result-kids" decorative /></div>
          {/* 看板 #982（Hank #458）：左邊重做、右邊主要位置下一關；
              沒有下一關（最後一站／下一站未解鎖）右鈕明寫回地圖，不假裝有下一關。
              回地圖入口保留左上返回鈕，不搶主要位置。 */}
          <div className="quiz-result-controls">
            <button className="big-btn big-btn-primary next-btn" data-ui="next-btn" type="button" data-testid="btn-replay" onClick={retry}>
              <Art id="ui/stage-skins/quiz-result-replay-r2" decorative /><span>再玩一次</span>
            </button>
            {onNextStage ? (
              <button
                type="button"
                className="big-btn big-btn-primary next-btn" data-ui="next-btn"
                data-testid="btn-next-stage"
                onClick={() => leaveResult(() => { pendingReturn = { key: returnKey, hearts }; onNextStage(); })}
              >
                <Art id="ui/stage-skins/practice-next" decorative /><span>下一關</span>
              </button>
            ) : (
              <button
                type="button"
                className="big-btn big-btn-primary next-btn" data-ui="next-btn"
                data-testid="btn-back-map"
                onClick={() => leaveResult(backToMap)}
              >
                <Art id="ui/stage-skins/back" decorative /><span>回地圖</span>
              </button>
            )}
          </div>

        </section>
      )}
      {phase === 'answer' && itemIdx === 0 && !guidesSeen[`quiz:${lesson.id}:${quizIndex}`] && (
        <GestureGuide
          guideKey={`quiz:${lesson.id}:${quizIndex}`}
          kind="drag"
          caption="點對的字，或拖進空格"
          fromSelector=".tray"
          toSelector='[data-testid="slot"]'
          ghostLabel="？"
          onSeen={onGuideSeen}
        />
      )}
      {burst && <StarBurst onDone={() => setBurst(false)} />}
    </main>
  );
}



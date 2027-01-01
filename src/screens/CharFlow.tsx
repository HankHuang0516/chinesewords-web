import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import type { CharData, Lesson, RubyChar } from '../data/types';
import { SentenceLine } from '../components/SentenceLine';
import sentenceWordList from '../story/sentence-words.json';
import { otherReadingIn } from '../data/reading';
import { TileBoard, seededShuffle, type Tile } from '../components/TileBoard';
import { StarBurst } from '../components/Stars';
import { say, sayDictationChar, sayFeedback, sayWrongCard, stopSaying } from '../speech/say';
import { usePromptSpeech } from '../speech/usePromptSpeech';
import { usePreloadWrongCards, wrongCardTarget } from '../speech/wrong-cards';
import { Art, lessonArtId } from '../art/Art';
import { STROKE_SPEED, currentSettings } from '../settings/settings';
import { celebrate, centerOf } from '../fx/celebrate';
import { WordCountingArt } from '../components/WordCountingArt';
import { DictationRecall } from './DictationRecall';
import { GestureGuide } from '../components/GestureGuide';
import { Chip, IconButton, PrimaryButton } from '../ui/components';
import './clay-r3-word.css';
import './clay-r2-stroke.css';
import './clay-r4-sentence.css';
import { GUIDE_HOLD_MS, guideDurationMs, medianGuidePath } from './stroke-guide';
import { quizParamsForStroke } from './stroke-leniency';
import { dedupeQuestions, flowSentences } from '../data/question-sequence';
import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';

export type FlowStep = 'stroke' | 'word' | 'sentence';

const WRITER_PADDING = 12;

export function CharStroke({
  data,
  guideKey,
  guideSeen,
  onGuideSeen,
  onWritingDone,
  alreadyWritten,
  clay,
  traceOnly = false,
  voiceScope,
}: {
  data: CharData;
  guideKey: string;
  guideSeen: boolean;
  onGuideSeen: (guideKey: string) => void;
  onWritingDone: (mistakes: number) => void;
  alreadyWritten: boolean;
  clay: boolean;
  /** 看板卡 1443 先描寫：單一畫板直接描，不示範筆順、無筆順／寫字鈕。 */
  traceOnly?: boolean;
  /** 看板卡 1529 先描寫進場念字：該字所屬課，查老師錄音用（同考試 voiceScope）。 */
  voiceScope?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const demoHostRef = useRef<HTMLDivElement>(null);
  const demoWriterRef = useRef<HanziWriter | null>(null);
  const demoRun = useRef(0);
  const quizRun = useRef(0);
  const nextStrokeRef = useRef(0);
  const [focusWriting, setFocusWriting] = useState(false);
  const mistakesRef = useRef(0);
  const lastSayRef = useRef(0);
  const autoStart = useRef<ReturnType<typeof setTimeout> | undefined>();
  const [phase, setPhase] = useState<'animating' | 'quiz' | 'done'>(alreadyWritten ? 'done' : traceOnly ? 'quiz' : 'animating');
  const [mistake, setMistake] = useState<{ stroke: number; revision: number } | null>(null);
  const mistakeRevision = useRef(0);
  const [surfaceSize, setSurfaceSize] = useState(0);
  const [burst, setBurst] = useState(false);
  const [showOther, setShowOther] = useState(false);

  // 看板卡 1529：先描寫每字每遍進場照考試念該字與字詞（data.say＋該課錄音）。
  // 元件以 index-rep-char 為 key 換字換遍重掛載，進場只念一次；下一字進場
  // playParts 會先停上一句，不重疊不串音。關聲音時 sayDictationChar 自行不播。
  useEffect(() => {
    if (!traceOnly) return;
    sayDictationChar(data.say, voiceScope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 看板 #571：leniency 收回 1.2；只有短筆＋平行後筆（堂第8筆情境）放寬
  // averageDistanceThreshold。參數逐筆不同，參數變換的筆用 quizStartStrokeNum
  // 重啟 quiz（已寫對的筆保留顯示），參數相同就讓原 quiz 繼續、不重啟。
  const startQuiz = useCallback((strokeNum = 0, resetMistakes = strokeNum === 0) => {
    const w = writerRef.current;
    if (!w) return;
    clearTimeout(autoStart.current);
    const run = ++quizRun.current;
    nextStrokeRef.current = strokeNum;
    if (resetMistakes) mistakesRef.current = 0;
    setMistake(null);
    setPhase('quiz');
    const medians = data.hanziWriter.medians;
    const params = quizParamsForStroke(medians, strokeNum);
    w.quiz({
      // 看板 #183：每次寫錯都播該筆紅色筆順引導（overlay 不擋筆，播放中提早下筆照常判定，不改計分）。
      showHintAfterMisses: false,
      leniency: params.leniency,
      averageDistanceThreshold: params.averageDistanceThreshold,
      quizStartStrokeNum: strokeNum,
      onMistake: (strokeData) => {
        if (run !== quizRun.current) return;
        mistakesRef.current += 1;
        setMistake({ stroke: strokeData.strokeNum, revision: ++mistakeRevision.current });
        const now = Date.now();
        if (now - lastSayRef.current > 1600) {
          lastSayRef.current = now;
          sayFeedback('wrong');
        }
      },
      onCorrectStroke: (strokeData) => {
        if (run !== quizRun.current) return;
        setMistake(null);
        const next = strokeData.strokeNum + 1;
        nextStrokeRef.current = next;
        if (next < medians.length) {
          const nextParams = quizParamsForStroke(medians, next);
          if (nextParams.averageDistanceThreshold !== params.averageDistanceThreshold) {
            // 等 hanzi-writer 把這一筆的完成動畫排完再重啟，避免互相干擾。
            setTimeout(() => {
              if (writerRef.current === w && run === quizRun.current) startQuiz(next);
            }, 0);
          }
        }
      },
      onComplete: () => {
        if (run !== quizRun.current) return;
        setMistake(null);
        setPhase('done');
        setBurst(true);
        celebrate('done', centerOf(boxRef.current));
        sayFeedback('correct');
        onWritingDone(mistakesRef.current);
      },
    });
  }, [onWritingDone, data.hanziWriter.medians]);

  // HanziWriter has no touch identifier tracking: a second touchstart
  // ends its current stroke, and any document touchend can finish it.
  // A multi-contact gesture is ambiguous; discard only the unfinished
  // stroke and wait until all contacts lift before accepting new ink.
  const restartUnfinishedRef = useRef(() => {});
  restartUnfinishedRef.current = () => {
    if (phase !== 'quiz' || nextStrokeRef.current >= data.hanziWriter.medians.length) return;
    writerRef.current?.cancelQuiz();
    startQuiz(nextStrokeRef.current, false);
  };

  useEffect(() => {
    const host = boxRef.current;
    if (!host || phase !== 'quiz') return;
    let active = false;
    let activeMouse = false;
    let pageHidden = false;
    const canWrite = () => !pageHidden && document.visibilityState !== 'hidden'
      && !phoneSideways() && !document.querySelector('dialog.orientation-notice[open]');
    const interrupt = () => {
      if (active || activeMouse) restartUnfinishedRef.current();
      active = false;
      activeMouse = false;
    };
    const onVisibility = () => { if (document.visibilityState === 'hidden') interrupt(); };
    const onPageHide = () => { pageHidden = true; interrupt(); };
    const onPageShow = () => { pageHidden = false; };
    // HanziWriter shares stroke state across mouse and touch listeners. A
    // foreign source must not replace or release the unfinished stroke.
    const interruptForeignStart = (event: TouchEvent | MouseEvent) => {
      interrupt();
      if (host.contains(event.target as Node)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const onDocumentStart = (event: TouchEvent) => {
      if (activeMouse) interruptForeignStart(event);
      else if (event.touches.length > 1 && (active || host.contains(event.target as Node))) interrupt();
    };
    const onDocumentMouseStart = (event: MouseEvent) => {
      if (active) interruptForeignStart(event);
    };
    const onDocumentEnd = (event: TouchEvent) => {
      // Also protect against an outside contact ending while writing.
      // Do not stop propagation on document: unrelated controls must work.
      if (activeMouse || (active && (!canWrite() || event.touches.length > 0))) interrupt();
      if (event.touches.length === 0) {
        active = false;
      }
    };
    const onHostStart = (event: TouchEvent) => {
      if (!canWrite() || event.touches.length > 1) {
        if (!canWrite()) interrupt();
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      // A fresh single-contact start also recovers if the browser coalesced
      // final release events from the previous multi-contact gesture.
      active = true;
    };
    const onHostMove = (event: TouchEvent) => {
      if (!canWrite()) interrupt();
      if (!active) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const onDocumentCancel = () => { active = false; };
    // HanziWriter observes mouse releases at document level. The same
    // interrupted-stroke generation guard must cover both input types.
    const onMouseStart = (event: MouseEvent) => {
      if (!canWrite()) {
        interrupt();
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (event.button === 0) activeMouse = true;
    };
    const onMouseMove = (event: MouseEvent) => {
      if (active && host.contains(event.target as Node)) event.stopPropagation();
      if (activeMouse && !canWrite()) interrupt();
    };
    const onMouseEnd = (event: MouseEvent) => {
      // mouseup can be emitted for a secondary button while the primary
      // button remains down. It must not finish the primary stroke.
      if (active || (activeMouse && (!canWrite() || event.button !== 0))) interrupt();
      activeMouse = false;
    };
    const orientation = window.matchMedia?.(SIDEWAYS_QUERY);
    const onOrientation = () => { if (orientation?.matches) interrupt(); };
    orientation?.addEventListener('change', onOrientation);
    window.addEventListener('blur', interrupt);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibility);
    host.addEventListener('mousedown', onMouseStart, true);
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('mouseup', onMouseEnd, true);
    document.addEventListener('mousedown', onDocumentMouseStart, true);
    document.addEventListener('touchstart', onDocumentStart, { capture: true, passive: false });
    document.addEventListener('touchend', onDocumentEnd, true);
    document.addEventListener('touchcancel', onDocumentCancel, true);
    host.addEventListener('touchstart', onHostStart, { capture: true, passive: false });
    host.addEventListener('touchmove', onHostMove, { capture: true, passive: false });
    return () => {
      orientation?.removeEventListener('change', onOrientation);
      window.removeEventListener('blur', interrupt);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibility);
      host.removeEventListener('mousedown', onMouseStart, true);
      document.removeEventListener('mousemove', onMouseMove, true);
      document.removeEventListener('mouseup', onMouseEnd, true);
      document.removeEventListener('mousedown', onDocumentMouseStart, true);
      document.removeEventListener('touchstart', onDocumentStart, true);
      document.removeEventListener('touchend', onDocumentEnd, true);
      document.removeEventListener('touchcancel', onDocumentCancel, true);
      host.removeEventListener('touchstart', onHostStart, true);
      host.removeEventListener('touchmove', onHostMove, true);
    };
  }, [phase, data.char]);

  const playAnimation = useCallback(() => {
    const demo = demoWriterRef.current;
    const w = writerRef.current;
    if (!w || !demo) return;
    clearTimeout(autoStart.current);
    const run = ++demoRun.current;
    ++quizRun.current;
    setFocusWriting(false);
    w.cancelQuiz();
    if (!alreadyWritten) void w.hideCharacter({ duration: 0 });
    setMistake(null);
    // The demonstration is a separate, read-only board; it never awards progress.
    setPhase('animating');
    demo.animateCharacter({
      onComplete: () => {
        if (demoWriterRef.current !== demo || run !== demoRun.current) return;
        if (alreadyWritten) setPhase('done');
        else startQuiz();
      },
    });
  }, [startQuiz, alreadyWritten]);

  useEffect(() => {
    const host = boxRef.current;
    const demoHost = demoHostRef.current;
    if (!host || (!traceOnly && !demoHost)) return;
    host.replaceChildren();
    demoHost?.replaceChildren();
    const edge = host.clientWidth;
    setSurfaceSize(edge);
    const createWriter = (target: HTMLDivElement, size: number, showCharacter: boolean) => HanziWriter.create(target, data.char, {
      width: size,
      height: size,
      padding: WRITER_PADDING,
      showOutline: true,
      showCharacter,
      strokeAnimationSpeed: STROKE_SPEED[currentSettings().strokeSpeed].speed,
      delayBetweenStrokes: STROKE_SPEED[currentSettings().strokeSpeed].gap,
      strokeColor: '#22223b',
      outlineColor: '#c9d6df',
      highlightColor: '#ffb703',
      drawingColor: '#4361ee',
      drawingWidth: 26,
      charDataLoader: (_char, onLoad) => onLoad(data.hanziWriter),
    });
    const writer = createWriter(host, edge, alreadyWritten);
    const demo = demoHost ? createWriter(demoHost, demoHost.clientWidth, true) : null;
    writerRef.current = writer;
    demoWriterRef.current = demo;
    let measured = edge;
    let demoMeasured = demoHost?.clientWidth ?? 0;
    const observer = new ResizeObserver(() => {
      const next = host.clientWidth;
      if (writerRef.current !== writer) return;
      if (next > 0 && next !== measured) {
        measured = next;
        writer.updateDimensions({ width: next, height: next, padding: WRITER_PADDING });
        setSurfaceSize(next);
      }
      const demoEdge = demoHost?.clientWidth ?? 0;
      if (demoEdge > 0 && demoEdge !== demoMeasured) {
        demoMeasured = demoEdge;
        demo?.updateDimensions({ width: demoEdge, height: demoEdge, padding: WRITER_PADDING });
      }
    });
    observer.observe(host);
    if (demoHost) observer.observe(demoHost);
    autoStart.current = alreadyWritten ? undefined : setTimeout(() => { if (traceOnly) startQuiz(); else playAnimation(); }, traceOnly ? 0 : 250);
    return () => {
      observer.disconnect();
      clearTimeout(autoStart.current);
      writerRef.current = null;
      demoWriterRef.current = null;
      ++demoRun.current;
      ++quizRun.current;
      writer.cancelQuiz();
      demo?.cancelQuiz();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.char]);

  return (
    <div className={`stroke-layout r2-dual-stroke${focusWriting ? ' r2-writing-focus' : ''}${traceOnly ? ' exam-trace-single' : ''}`}>
      {!traceOnly && (<div className="r2-stroke-controls">
        <button type="button" className="r2-stroke-action" data-testid="btn-say" aria-label="點我聽" onClick={() => say(data.say)}>
          <Art id={clay ? "ui/stage-skins/stroke-say" : "ui/speaker"} decorative /> <span>點我聽</span>
        </button>
        <button type="button" className="r2-stroke-action" aria-label="重新播放筆順" onClick={playAnimation}>
          <Art id="ui/stage-skins/stroke-repeat-r2" decorative />
        </button>
      </div>)}
      {traceOnly && phase === 'quiz' && (
        <div className="r2-stroke-controls">
          <button type="button" className="r2-stroke-action trace-relisten" data-testid="btn-trace-say" aria-label="再聽一次" onClick={() => sayDictationChar(data.say, voiceScope)}>
            <Art id={clay ? "ui/stage-skins/stroke-say" : "ui/speaker"} decorative /> <span>再聽一次</span>
          </button>
        </div>
      )}
      {!traceOnly && (<div className="r2-stroke-demo">
        <div className="writer-box r2-demo-box" data-testid="stroke-demo-board" aria-hidden="true">
          <div ref={demoHostRef} className="r2-demo-host" />
        </div>
        <button type="button" className="r2-stroke-action" data-testid="btn-replay" onClick={() => { say(data.say); playAnimation(); }}>
          <Art id={clay ? "ui/stage-skins/stroke-replay" : "ui/play"} decorative /> <span>筆順</span>
        </button>
      </div>)}
      <div className="stroke-main r2-writing-easel">
        <div
          className="writer-box"
          data-testid="writer-box"
          data-phase={phase}
        >
          <div className="mizige" aria-hidden>
            <span className="mizige-h" />
            <span className="mizige-v" />
            <span className="mizige-d1" />
            <span className="mizige-d2" />
          </div>
          <div
            ref={boxRef}
            className="writer-host"
            onTouchCancelCapture={() => {
              // HanziWriter otherwise holds a cancelled touch until the next start.
              // Restore the first unfinished stroke without losing real mistakes.
              if (phase !== 'quiz' || nextStrokeRef.current >= data.hanziWriter.medians.length) return;
              writerRef.current?.cancelQuiz();
              startQuiz(nextStrokeRef.current, false);
            }}
            onMouseDownCapture={(event) => {
              // HanziWriter listens for native mousedown regardless of button.
              // Only a left mouse press may begin a writing stroke; touch stays native.
              if (event.button !== 0) {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
          />
          {phase === 'quiz' && mistake && surfaceSize > 0 && (
            <div
              key={mistake.revision}
              className="stroke-mistake-hint"
              data-testid="stroke-mistake-hint"
              data-revision={mistake.revision}
              data-stroke={mistake.stroke}
              data-guide="red-median"
              aria-hidden="true"
              style={{ animationDuration: `${guideDurationMs(data.hanziWriter.medians[mistake.stroke]) + GUIDE_HOLD_MS}ms` }}
              onAnimationEnd={(e) => {
                if (e.animationName !== 'stroke-guide-hold') return;
                setMistake(current => current?.revision === mistake.revision ? null : current);
              }}
            >
              <svg viewBox={`0 0 ${surfaceSize} ${surfaceSize}`} focusable="false">
                <path
                  className="stroke-guide-path"
                  d={medianGuidePath(data.hanziWriter.medians[mistake.stroke])}
                  pathLength={1}
                  style={{ animationDuration: `${guideDurationMs(data.hanziWriter.medians[mistake.stroke])}ms` }}
                  transform={HanziWriter.getScalingTransform(surfaceSize, surfaceSize, WRITER_PADDING).transform}
                />
              </svg>
            </div>
          )}
          {phase === 'quiz' && <span data-testid="quiz-ready" hidden />}
          {burst && <StarBurst onDone={() => setBurst(false)} />}
          {phase === 'quiz' && !guideSeen && (
            <GestureGuide
              guideKey={guideKey}
              kind="trace"
              caption=""   /* 「跟著手指，寫第一筆」寫在字框下面的提示列，不蓋住要描的字 */
              toSelector='[data-testid="writer-box"]'
              tracePoints={(data.hanziWriter.medians[0] ?? []).map(([x, y]) => {
                const edge = surfaceSize || 300;
                return {
                  x: (WRITER_PADDING + (x / 1024) * (edge - WRITER_PADDING * 2)) / edge,
                  y: (WRITER_PADDING + (1 - (y + 124) / 1024) * (edge - WRITER_PADDING * 2)) / edge,
                };
              })}
              onSeen={onGuideSeen}
            />
          )}
        </div>
        {!traceOnly && (<button
          type="button"
          className="r2-stroke-action"
          data-testid="btn-rewrite"
          onClick={() => {
            ++demoRun.current;
            setFocusWriting(true);
            // First tap enlarges the board without discarding a partially written character.
            if (!focusWriting && phase === 'quiz') return;
            writerRef.current?.cancelQuiz();
            void writerRef.current?.hideCharacter({ duration: 0 });
            startQuiz();
          }}
        >
          <Art id={clay ? "ui/stage-skins/stroke-write" : "ui/pencil"} decorative /> <span>寫字</span>
        </button>)}
      </div>
      <div className="r2-stroke-message">
        {/* 播放筆順時不再多一塊「看筆順」：播放鈕下面已經寫「筆順」。留住位置，按鈕不跳動。 */}
        <p className={`stroke-hint flow-mascot-inline${phase === 'animating' ? ' stroke-hint-idle' : ''}`} role="status">
          {phase === 'quiz' && <>{traceOnly ? '在淡色的字上面描寫' : guideSeen ? '換你寫寫看' : '跟著手指，寫第一筆'} <Art id="ui/pencil" alt="鉛筆" decorative /></>}
          {phase === 'done' && <>寫完了，好棒！<Art id="ui/star" alt="金色星星" decorative /></>}
        </p>
      </div>
      <aside className="stroke-side">
        <div className="stroke-reference">
          <p className="stroke-meta stroke-meta-inline" data-testid="stroke-meta-inline">
            {currentSettings().zhuyin && <span>注音：{data.zhuyin}</span>}
            <span>部首：{data.radical}</span>
            <span className="stroke-count">{data.strokeCount} 畫</span>
          </p>
          {data.otherReadings.length > 0 && (
            <div className="other-readings">
              <button
                type="button"
                className="chip-btn" data-ui="chip"
                onClick={() => setShowOther((s) => !s)}
                aria-expanded={showOther}
              >
                另一個讀音
              </button>
              {showOther &&
                data.otherReadings.map(([z, words]) => (
                  <p key={z} className="other-reading-line">
                    {words.length ? `${z}：${words.join('、')}` : z}
                  </p>
                ))}
            </div>
          )}
        </div>
      </aside>
      <Art id="ui/stage-skins/stroke-mascot-r2" className="r2-stroke-mascot" decorative />
    </div>
  );
}

function makeTiles(items: RubyChar[], seed: string, rotate: boolean): Tile[] {
  const tiles = items.map((item, i) => ({
    id: `${seed}-${i}-${item.c}`,
    item,
    // 看板 #203：旋轉 ±8 度時 bounding box 與鄰卡/格子重疊互擋，降為 ±3 度。
    rotate: rotate ? ((i * 37) % 7) - 3 : 0,
  }));
  const shuffled = seededShuffle(tiles, seed);
  // 洗完跟答案順序一樣就轉一格，免得不用拼
  if (shuffled.length > 1 && shuffled.every((t, i) => t.item.c === items[i]?.c)) {
    shuffled.push(shuffled.shift()!);
  }
  return shuffled;
}

export function CharFlow({
  lesson,
  data,
  step,
  guidesSeen,
  onGuideSeen,
  onStepChange,
  onBack,
  onBackToMap,
  onFinish,
  onWritingDone,
  dictationPending,
  onDictationResult,
}: {
  lesson: Lesson;
  data: CharData;
  step: FlowStep;
  guidesSeen: Record<string, boolean>;
  onGuideSeen: (guideKey: string) => void;
  onStepChange: (step: FlowStep) => void;
  onBack: () => void;
  onBackToMap: () => void;
  onFinish: () => void;
  onWritingDone: (mistakes: number) => void;
  /** 存檔裡這個字還欠一次默寫重現（中斷續玩） */
  dictationPending: boolean;
  onDictationResult: (score: number, pending: boolean) => void;
}) {
  /** 換行不拆開的詞：故事詞表＋這一課的語詞 */
  const sentenceWords = useMemo(() => new Set([...sentenceWordList, ...lesson.chars.flatMap((c) => c.words.map((w) => w.w))]), [lesson]);
  const [strokeDone, setStrokeDone] = useState(false);
  const [wordDone, setWordDone] = useState(false);
  const [zhuyinRevealed, setZhuyinRevealed] = useState(false);
  // 看板 #980：拼句注音默認隱藏（show＋build），答錯才慢慢浮現；與拼詞狀態分開，換題/進關重置。
  const [sentZhuyinRevealed, setSentZhuyinRevealed] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const [sentIdx, setSentIdx] = useState(0);
  const [sentPhase, setSentPhase] = useState<'show' | 'build' | 'done'>('show');
  const [burst, setBurst] = useState(false);
  // 白紙默寫（#100）：寫字關下一步先默寫；<60 分隔一關重現，
  // 每重現一次消耗一關，最後一關後的默寫低分就結束，不無限循環。
  const [recallActive, setRecallActive] = useState(false);
  const [recallSeq, setRecallSeq] = useState(0);
  const [recallIsRepeat, setRecallIsRepeat] = useState(false);
  const [recallCanReappear, setRecallCanReappear] = useState(false);
  const [initialRecallDone, setInitialRecallDone] = useState(false);
  const [reappearDue, setReappearDue] = useState(false);
  const [pendingFinish, setPendingFinish] = useState(false);

  // #905：拼詞與拼句是同一輪連續出題，以內容去重——拼句不得重出拼詞已出的詞
  // （k1-01「拍」：拼詞「拍一拍」後拼句又是「拍一拍」），同組內重複也只留第一筆。
  const words = useMemo(() => dedupeQuestions(data.words, (w) => w.w), [data.words]);
  // 跨關去重只在真的照流程做完拼詞關、由 advanceRegular 進拼句時套用。
  // 直接跳進拼句（地圖點選／深連結／筆順跳拼句／拼詞未做完就跳）時
  // 上一題不是拼詞，不套去重，否則 k1-01「拍」拼句只剩「拍一拍」
  // 被濾光、整關空白（btn-scatter 不存在，cw#510 ipad e2e 紅）。
  // 不能只看首次 mount 的 step：同一 CharFlow 內 hash 換 step 不 remount。
  const [flowedThroughWords, setFlowedThroughWords] = useState(false);
  const wordTexts = useMemo(() => new Set(words.map((w) => w.w)), [words]);
  const sentences = useMemo(
    () => flowSentences(data.sentences, (sent) => sent.text, wordTexts, flowedThroughWords),
    [data.sentences, wordTexts, flowedThroughWords],
  );
  // 照流程做完拼詞後拼句還剩幾題（nextKind 用：剩 0 就直接結束，
  // 不進空白拼句關）。
  const flowSentenceCount = useMemo(
    () => flowSentences(data.sentences, (sent) => sent.text, wordTexts, true).length,
    [data.sentences, wordTexts],
  );
  const word = words[wordIdx];
  const sentence = sentences[sentIdx];
  // 這個詞裡的音跟字卡不同（字卡 ㄅㄟˋ、「背書包」ㄅㄟ）：拼好後顯示注音並寫出來，不讓孩子把兩個音當成一個。
  const wordReading = step === 'word' && word && currentSettings().zhuyin ? otherReadingIn(word.ruby, data.char, data.zhuyin) : null;
  // 看板 #980：換題/重進關卡重置注音隱藏（答錯浮現只維持到該題完成）。
  useEffect(() => { setZhuyinRevealed(false); }, [step, data.char, wordIdx]);
  useEffect(() => { setSentZhuyinRevealed(false); }, [step, data.char, sentIdx]);
  const canAdvance = step === 'stroke' ? strokeDone : step === 'word' ? !word || wordDone : !sentence || sentPhase === 'done';
  const prompt = step === 'stroke' ? data.say : step === 'word' ? word?.w : sentence?.text;
  // 默寫中不念答案：提示語音整段停掉，默寫結束進下一關才念那一關的題目
  usePromptSpeech(
    recallActive
      ? `${lesson.id}/${data.char}/dictation/${recallSeq}`
      : `${lesson.id}/${data.char}/${step}/${wordIdx}/${sentIdx}`,
    recallActive ? '' : prompt ?? '',
  );

  const wordTiles = useMemo(() => {
    if (!word) return [];
    const distractorPool = lesson.chars
      .map((c) => c.char)
      .filter((c) => !word.w.includes(c));
    const items = [...word.ruby];
    // Target tray holds four cards; fill short words with extra distractors.
    const needed = Math.max(1, 4 - word.ruby.length);
    for (let i = 0; i < needed && distractorPool.length > 0; i += 1) {
      const distractor = distractorPool[(data.char.charCodeAt(0) + wordIdx + i) % distractorPool.length];
      const dData = lesson.chars.find((c) => c.char === distractor);
      if (dData && !items.some((item) => item.c === dData.char)) {
        items.push({ c: dData.char, z: dData.zhuyin });
      }
    }
    return makeTiles(items, `word-${lesson.id}-${data.char}-${word.w}`, false);
  }, [word, lesson, data.char, wordIdx]);

  const sentTiles = useMemo(() => {
    if (!sentence) return [];
    const items = sentence.ruby.filter((r) => r.z !== null || /[\u4e00-\u9fff]/.test(r.c));
    return makeTiles(items, `sent-${lesson.id}-${data.char}-${sentence.text}`, true);
  }, [sentence, lesson.id, data.char]);
  usePreloadWrongCards(`${lesson.id}/${data.char}/${step}/${wordIdx}/${sentIdx}`,
    (step === 'word' ? wordTiles : step === 'sentence' ? sentTiles : []).map((t) => wrongCardTarget(lesson.chars, t.item.c, t.item.z)));
  const sentSlots = useMemo(
    () =>
      sentence
        ? sentence.ruby.filter((r) => r.z !== null || /[\u4e00-\u9fff]/.test(r.c))
        : [],
    [sentence],
  );

  type ResumeKind = 'word' | 'sentence' | 'finish';
  const nextKind = (): ResumeKind => {
    if (step === 'stroke') {
      if (words.length > 0) return 'word';
      if (sentences.length > 0) return 'sentence';
      return 'finish';
    }
    if (step === 'word') {
      if (wordIdx + 1 < words.length) return 'word';
      // 跨關去重後拼句剩 0 題（k1-01「拍」）就直接結束，不進空白關
      if (flowSentenceCount > 0) return 'sentence';
      return 'finish';
    }
    return sentIdx + 1 < sentences.length ? 'sentence' : 'finish';
  };

  /** 把底層關卡推進到下一關（默寫畫面蓋在上面，默寫完直接露出那一關）。 */
  const advanceRegular = (): ResumeKind => {
    const kind = nextKind();
    if (kind === 'word') {
      if (step === 'stroke') onStepChange('word');
      else {
        setWordDone(false);
        setWordIdx(wordIdx + 1); setZhuyinRevealed(false); setWordDone(false);
      }
    } else if (kind === 'sentence') {
      if (step === 'word') setFlowedThroughWords(true);
      if (step !== 'sentence') onStepChange('sentence');
      else setSentIdx(sentIdx + 1);
      setSentZhuyinRevealed(false);
      setSentPhase('show');
    }
    return kind;
  };

  const showRecall = (isRepeat: boolean) => {
    const kind = advanceRegular();
    // 後面還有 regular 關才排得下重現；默寫後直接結束的低分不重現
    setRecallCanReappear(kind !== 'finish');
    setPendingFinish(kind === 'finish');
    setRecallIsRepeat(isRepeat);
    setRecallSeq((s) => s + 1);
    setRecallActive(true);
  };

  const next = () => {
    if (!canAdvance) return;
    stopSaying();
    window.scrollTo(0, 0);
    if (step === 'stroke' && !initialRecallDone) {
      showRecall(dictationPending);
      return;
    }
    if (reappearDue) {
      setReappearDue(false);
      showRecall(true);
      return;
    }
    if (advanceRegular() === 'finish') onFinish();
  };

  const handleDictationResult = (score: number) => {
    const reappear = score < 60 && recallCanReappear;
    setInitialRecallDone(true);
    setReappearDue(reappear);
    onDictationResult(score, reappear);
  };

  const handleDictationNext = () => {
    stopSaying();
    window.scrollTo(0, 0);
    setRecallActive(false);
    if (pendingFinish) {
      setPendingFinish(false);
      onFinish();
    }
  };

  const clay = step === 'stroke';
  const clayPractice = step !== 'stroke';
  const stepLabel = step === 'stroke' ? '看筆順、寫一寫' : step === 'word' ? '拼詞' : '拼句';

  if (recallActive) {
    return (
      <DictationRecall
        key={recallSeq}
        data={data}
        guideKey={`dictation:${lesson.id}:${data.char}`}
        guideSeen={Boolean(guidesSeen[`dictation:${lesson.id}:${data.char}`])}
        onGuideSeen={onGuideSeen}
        isRepeat={recallIsRepeat}
        canReappear={recallCanReappear}
        onResult={handleDictationResult}
        onNext={handleDictationNext}
        onBackToMap={onBackToMap}
      />
    );
  }

  return (
    <main className={`screen flow-screen flow-${step}${clay ? ' clay-stroke' : clayPractice ? ` clay-practice clay-${step}` : ''}`}>
      <header className="topbar">
        {/* 看板 #157：拼句頁首返回改共用 IconButton；筆順/拼詞（#156）維持原鈕 */}
        {step === 'sentence' ? (
          <IconButton className="round-btn" aria-label="回上一步" data-testid="btn-flow-back" onClick={onBack}>
            <Art id="ui/stage-skins/sentence-back" alt="左箭頭" decorative />
          </IconButton>
        ) : (
          <button type="button" className="round-btn" data-ui="icon-btn" aria-label="回上一步" data-testid="btn-flow-back" onClick={onBack}>
            <Art id={clay || clayPractice ? "ui/stage-skins/back" : "ui/arrow-left"} alt="左箭頭" decorative />
          </button>
        )}
        <h1 className={step === 'word' ? 'r4-word-heading' : 'map-title'}>
          {step === 'word' ? <>拼詞 {wordDone && wordReading
            ? <span className="r4-word-hint r4-word-reading" role="status" data-testid="word-reading">「{data.char}」這裡念 {wordReading}</span>
            : <span className="r4-word-hint">把字卡拖進空格</span>}</> : <>「{data.char}」{stepLabel}</>}
        </h1>
        {step === 'word' && prompt && (
          <button type="button" className="round-btn r3-word-replay" data-ui="icon-btn" data-testid="btn-prompt-replay" aria-label="點我聽" onClick={() => say(prompt)}>
            <Art id="ui/stage-skins/stroke-say" decorative />
          </button>
        )}
        {step === 'sentence' && <span className="flow-dots" aria-hidden>
          <span className="dot" /><span className="dot" /><span className="dot dot-on" />
        </span>}
      </header>

      {step === 'stroke' && <CharStroke data={data} guideKey={`stroke:${lesson.id}:${data.char}`} guideSeen={Boolean(guidesSeen[`stroke:${lesson.id}:${data.char}`])} onGuideSeen={onGuideSeen} alreadyWritten={strokeDone} onWritingDone={(mistakes) => { setStrokeDone(true); onWritingDone(mistakes); }} clay={clay} />}

      {step === 'sentence' && prompt && (
        <div className="flow-prompt-audio">
          <Chip className="chip-btn" data-testid="btn-prompt-replay" onClick={() => say(prompt)}>
            <Art id={clayPractice ? "ui/stage-skins/stroke-say" : "ui/speaker"} decorative /> 點我聽
          </Chip>
        </div>
      )}

      {step === 'word' && word && (
        <section className={`build-section r3-word-stage ${zhuyinRevealed ? "zhuyin-revealed" : "zhuyin-hidden"}`} data-word-length={word.ruby.length} data-long={wordTiles.length > 4} aria-label="把字卡拖進格子，拼出一個詞">
          <WordCountingArt word={word.w} lesson={lesson} />
          <TileBoard
            key={`w-${wordIdx}`}
            slots={word.ruby}
            slotSize={72}
            middle={
              <div className="r3-word-actions">
                <Art id="ui/stage-skins/word-mascot-r3" decorative className="r3-word-mascot" />
                <button type="button" className="big-btn big-btn-primary next-btn r1-orange-next r3-word-next" data-ui="next-btn"
                  aria-label="下一步" data-testid="btn-next" disabled={!canAdvance} onClick={next}>
                  <Art id="ui/stage-skins/practice-next" decorative />
                  <span className="r1-next-label">下一步</span>
                </button>
              </div>
            }
            completed={wordDone}
            hintAfter={2}
            hideZhuyinLabel={!zhuyinRevealed}
            onWrong={(chose, _slot, zhuyin) => { setZhuyinRevealed(true); sayWrongCard(wrongCardTarget(lesson.chars, chose, zhuyin)); return true; }}
            tiles={wordTiles}
            onComplete={() => {
              setWordDone(true);
              if (wordReading) setZhuyinRevealed(true);
              sayFeedback('complete', word.w);
              setBurst(true);
              celebrate('correct');
            }}
          />
          {burst && <StarBurst onDone={() => setBurst(false)} />}
          {!guidesSeen[`word:${lesson.id}:${data.char}`] && (
            <GestureGuide
              guideKey={`word:${lesson.id}:${data.char}`}
              kind="drag"
              caption="把字卡拖進格子"
              fromSelector=".tray .tile"
              toSelector='[data-testid="slot"][data-index="0"]'
              ghostLabel="？"
              avoid
              onSeen={onGuideSeen}
            />
          )}
        </section>
      )}

      {step === 'sentence' && sentence && (
        <section className={`build-section r4-sentence-stage ${sentPhase === 'done' || sentZhuyinRevealed ? 'zhuyin-revealed' : 'zhuyin-hidden'}`}>
          {/* Target sentence stage shows the boy/girl stage skin while building;
              the lesson illustration still appears on the done screen below. */}
          {clayPractice && sentPhase !== 'done' && <Art id="ui/stage-skins/sentence-art" decorative className="practice-lesson-art" />}
          {sentPhase === 'show' && (
            <div className="sentence-show">
              <SentenceLine ruby={sentence.ruby} words={sentenceWords} size={64} highlight={data.char} hideZhuyinLabel={!sentZhuyinRevealed} />
              <div className="sentence-actions">
                <PrimaryButton
                  className="big-btn big-btn-primary"
                  data-testid="btn-scatter"
                  onClick={() => setSentPhase('build')}
                >
                  <Art id={clayPractice ? "ui/stage-skins/quiz-next" : "ui/puzzle"} alt="拼圖" decorative /> 開始拼
                </PrimaryButton>
              </div>
              {!guidesSeen[`sentence:${lesson.id}:${data.char}`] && (
                <GestureGuide
                  guideKey={`sentence:${lesson.id}:${data.char}`}
                  kind="tap"
                  caption="點開始拼"
                  toSelector='[data-testid="btn-scatter"]'
                  avoid
                  onSeen={onGuideSeen}
                />
              )}
            </div>
          )}
          {sentPhase === 'build' && (
            <>
              <div className="sentence-build-hint">
                <p className="build-prompt flow-mascot-inline">把字卡拖回格子裡</p>
              </div>
              <TileBoard
                key={`s-${sentIdx}`}
                slots={sentSlots}
                tiles={sentTiles}
                hintAfter={2}
                hideZhuyinLabel={!sentZhuyinRevealed}
                onWrong={(chose, _slot, zhuyin) => { setSentZhuyinRevealed(true); sayWrongCard(wrongCardTarget(lesson.chars, chose, zhuyin)); return true; }}
                slotSize={76}
                onComplete={() => {
                  setSentPhase('done');
                  sayFeedback('complete', sentence.text);
                  setBurst(true);
                  celebrate('correct');
                }}
              />
              {!guidesSeen[`sentence-build:${lesson.id}:${data.char}`] && (
                <GestureGuide
                  guideKey={`sentence-build:${lesson.id}:${data.char}`}
                  kind="drag"
                  caption=""   /* 畫面上已經有同一句提示 */
                  avoid
                  fromSelector=".tray .tile"
                  toSelector='[data-testid="slot"][data-index="0"]'
                  ghostLabel="？"
                  onSeen={onGuideSeen}
                />
              )}
            </>
          )}
          {sentPhase === 'done' && (
            <div className="sentence-done">
              <div className="emoji-pic" data-testid="emoji-pic">
                <Art missingText={clayPractice ? "插圖準備中" : undefined} id={lessonArtId(lesson.id, sentence.art)} alt={sentence.art} />
              </div>
              <SentenceLine ruby={sentence.ruby} words={sentenceWords} size={64} highlight={data.char} />
            </div>
          )}
          {burst && <StarBurst onDone={() => setBurst(false)} />}
        </section>
      )}

      {(step !== 'word' || !word) && <footer className="flow-footer r1-learning-footer">
        {step !== 'stroke' && <Art id="ui/stage-skins/map-mascot" decorative className="r1-learning-mascot" />}
        {step === 'sentence' ? (
          <button
            type="button"
            className="big-btn big-btn-primary next-btn r1-orange-next r4-next-reveal" data-ui="next-btn" aria-label="下一步"
            data-testid="btn-next"
            disabled={!canAdvance}
            onClick={next}
          >
            <Art id="ui/stage-skins/practice-next" decorative /><span className="r1-next-label">下一步</span>
          </button>
        ) : (
          <button
            type="button"
            className="big-btn big-btn-primary next-btn r1-orange-next r4-next-reveal" data-ui="next-btn" aria-label="下一步"
            data-testid="btn-next"
            disabled={!canAdvance}
            onClick={next}
          >
            <Art id={clay ? "ui/stage-skins/stroke-next" : "ui/stage-skins/practice-next"} decorative /><span className="r1-next-label">下一步</span>
          </button>
        )}
      </footer>}
    </main>
  );
}


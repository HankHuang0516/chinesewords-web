import { artMediaUrl } from '../media/shared-media';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isClayLesson } from '../appInfo';
import HanziWriter from 'hanzi-writer';
import type { CharData, Lesson, RubyChar } from '../data/types';
import { RubyLine } from '../components/Ruby';
import { TileBoard, seededShuffle, type Tile } from '../components/TileBoard';
import { dedupeQuestions } from '../data/question-sequence';
import { StarBurst } from '../components/Stars';
import { say, sayFeedback, stopSaying } from '../speech/say';
import { usePromptSpeech } from '../speech/usePromptSpeech';
import { Art, lessonArtId } from '../art/Art';
import { STROKE_SPEED, currentSettings } from '../settings/settings';
import { celebrate, centerOf } from '../fx/celebrate';
import { ClayWrite } from './ClayWrite';
import { useSingleTouchActivation } from '../components/useSingleTouchActivation';
import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';
import './writing-space.css';
import './picture-quiz.css';
import './image-memory.css';
import imageMemoryRows from '../data/bpmf-image-memory.json';
import { GUIDE_HOLD_MS, guideDurationMs, medianGuidePath } from './stroke-guide';

export type FlowStep = 'image' | 'stroke' | 'word' | 'sentence';

// word／wordZhuyin＝這一關的例字（聽寫、測驗、「爸爸的ㄅ」都用它）；pic／picZhuyin＝記憶圖上畫的東西，沒寫就跟例字一樣
type ImageMemoryRow = { level: string; symbol: string; word: string; slogan: string; shape: string; art: string; wordZhuyin: string[]; pic?: string; picZhuyin?: string[] };
const picOf = (r: ImageMemoryRow) => ({ name: r.pic ?? r.word, zhuyin: (r.picZhuyin ?? r.wordZhuyin).join(' ') });
const imageMemory = imageMemoryRows as ImageMemoryRow[];

const WRITER_PADDING = 12;

function CharStroke({
  lessonId,
  data,
  onWritingDone,
  clay,
  clayMode,
  memoryCard,
}: {
  lessonId: string;
  data: CharData;
  onWritingDone: (mistakes: number) => void;
  clay: boolean;
  clayMode: boolean;
  memoryCard?: ImageMemoryRow;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const mistakesRef = useRef(0);
  const lastSayRef = useRef(0);
  const [phase, setPhase] = useState<'animating' | 'quiz' | 'done'>('animating');
  const [hint, setHint] = useState<{ stroke: number; revision: number } | null>(null);
  const hintRevision = useRef(0);
  const autoStart = useRef<ReturnType<typeof setTimeout>>();
  const animationRun = useRef(0);
  const nextTraceStroke = useRef(0);
  const [surfaceSize, setSurfaceSize] = useState(0);
  const showHint = useCallback((stroke: number) => {
    setHint({ stroke, revision: ++hintRevision.current });
  }, []);
  const clearHint = useCallback(() => setHint(null), []);
  const [burst, setBurst] = useState(false);
  const [showOther, setShowOther] = useState(false);
  const [clayKey, setClayKey] = useState(0);
  const [clayInstruction, setClayInstruction] = useState('');

  const startQuiz = useCallback((strokeNum = 0, resetMistakes = true) => {
    const w = writerRef.current;
    if (!w) return;
    const run = ++animationRun.current; // Supersede older animation and quiz callbacks.
    nextTraceStroke.current = strokeNum;
    clearTimeout(autoStart.current);
    clearHint();
    if (resetMistakes) mistakesRef.current = 0;
    setPhase('quiz');
    if (clayMode) return; // 方案 B：寫的步驟改黏土捏字，不啟動描寫 quiz
    w.quiz({
      showHintAfterMisses: false,
      leniency: 1.2,
      quizStartStrokeNum: strokeNum,
      onMistake: (strokeData) => {
        if (writerRef.current !== w || run !== animationRun.current) return;
        mistakesRef.current += 1;
        showHint(strokeData.strokeNum);
        const now = Date.now();
        if (now - lastSayRef.current > 1600) {
          lastSayRef.current = now;
          sayFeedback('wrong', '再試一次');
        }
      },
      onCorrectStroke: (strokeData) => {
        if (writerRef.current !== w || run !== animationRun.current) return;
        nextTraceStroke.current = strokeData.strokeNum + 1;
        clearHint();
      },
      onComplete: () => {
        if (writerRef.current !== w || run !== animationRun.current) return;
        clearHint();
        setPhase('done');
        setBurst(true);
        celebrate('done', centerOf(boxRef.current));
        sayFeedback('complete', '寫得好！');
        onWritingDone(mistakesRef.current);
      },
    });
  }, [onWritingDone, clayMode, showHint, clearHint]);

  // HanziWriter listens for document touchend, but does not discard a
  // canceled touch. Restart at the next unfinished stroke before later
  // releases reach the writer; preserve real mistakes and finished strokes.
  const restartTraceRef = useRef(() => {});
  restartTraceRef.current = () => {
    if (phase !== 'quiz' || clayMode || nextTraceStroke.current >= data.hanziWriter.medians.length) return;
    writerRef.current?.cancelQuiz();
    startQuiz(nextTraceStroke.current, false);
  };
  useEffect(() => {
    const host = boxRef.current;
    if (!host || clayMode || phase !== 'quiz') return;
    let active = false;
    let activeMouse = false;
    let pageHidden = false;
    const canWrite = () => !pageHidden && document.visibilityState !== 'hidden'
      && !phoneSideways() && !document.querySelector('dialog.orientation-notice[open]');
    const cancel = () => {
      if (active || activeMouse) restartTraceRef.current();
      active = false;
      activeMouse = false;
    };
    const onPageHide = () => { pageHidden = true; cancel(); };
    const onPageShow = () => { pageHidden = false; };
    const onVisibility = () => { if (document.visibilityState === 'hidden') cancel(); };
    // HanziWriter treats every touchstart and document touchend as a stroke
    // boundary. A second finger (even outside the board) must discard the
    // pending stroke before either of its releases can grade it.
    // The writer also shares document-level mouseup and touchend listeners.
    // Interrupt a stroke from the other input source without swallowing an
    // independent control outside the writing surface.
    const cancelForeignStart = (event: MouseEvent | TouchEvent) => {
      cancel();
      if (host.contains(event.target as Node)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const onDocumentTouchStart = (event: TouchEvent) => {
      if (activeMouse) cancelForeignStart(event);
      else if (active && event.touches?.length > 1) cancel();
    };
    const onDocumentMouseStart = (event: MouseEvent) => {
      if (active) cancelForeignStart(event);
    };
    const start = (event: TouchEvent) => {
      if (!canWrite() || event.touches?.length > 1) {
        cancel();
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      active = true;
    };
    const end = () => {
      if (activeMouse || (active && !canWrite())) cancel();
      active = false;
    };
    const mouseStart = (event: MouseEvent) => {
      if (!canWrite() || event.button !== 0) {
        cancel();
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.button === 0) activeMouse = true;
    };
    const mouseEnd = (event: MouseEvent) => {
      if (active || (activeMouse && (!canWrite() || event.button !== 0))) cancel();
      activeMouse = false;
    };
    const move = () => { if (!canWrite()) cancel(); };
    const touchMove = (event: TouchEvent) => {
      if (activeMouse && host.contains(event.target as Node)) event.stopPropagation();
      move();
    };
    const mouseMove = (event: MouseEvent) => {
      if (active && host.contains(event.target as Node)) event.stopPropagation();
      move();
    };
    // Capture before HanziWriter's document-level release listener, including
    // the interval between pagehide and pageshow on a restored page.
    document.addEventListener('touchstart', onDocumentTouchStart, { capture: true, passive: false });
    document.addEventListener('mousedown', onDocumentMouseStart, true);
    host.addEventListener('touchstart', start, { capture: true, passive: false });
    document.addEventListener('touchend', end, true);
    document.addEventListener('touchcancel', cancel, true);
    host.addEventListener('mousedown', mouseStart, true);
    document.addEventListener('mouseup', mouseEnd, true);
    document.addEventListener('touchmove', touchMove, true);
    document.addEventListener('mousemove', mouseMove, true);
    const orientation = window.matchMedia?.(SIDEWAYS_QUERY);
    const onOrientation = () => { if (orientation?.matches) cancel(); };
    orientation?.addEventListener('change', onOrientation);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('touchstart', onDocumentTouchStart, true);
      document.removeEventListener('mousedown', onDocumentMouseStart, true);
      host.removeEventListener('touchstart', start, true);
      document.removeEventListener('touchend', end, true);
      document.removeEventListener('touchcancel', cancel, true);
      host.removeEventListener('mousedown', mouseStart, true);
      document.removeEventListener('mouseup', mouseEnd, true);
      document.removeEventListener('touchmove', touchMove, true);
      document.removeEventListener('mousemove', mouseMove, true);
      orientation?.removeEventListener('change', onOrientation);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [clayMode, phase, data.char]);

  const playAnimation = useCallback(() => {
    const w = writerRef.current;
    if (!w) return;
    const run = ++animationRun.current;
    clearTimeout(autoStart.current);
    clearHint();
    w.cancelQuiz();
    setPhase('animating');
    w.animateCharacter({
      onComplete: (result) => {
        if (!result.canceled && writerRef.current === w && run === animationRun.current) startQuiz();
      },
    });
  }, [startQuiz, clearHint]);

  useEffect(() => {
    const host = boxRef.current;
    if (!host) return;
    host.replaceChildren();
    let edge = host.clientWidth;
    setSurfaceSize(edge);
    const writer = HanziWriter.create(host, data.char, {
      width: edge,
      height: edge,
      padding: WRITER_PADDING,
      showOutline: true,
      showCharacter: false,
      strokeAnimationSpeed: STROKE_SPEED[currentSettings().strokeSpeed].speed,
      delayBetweenStrokes: STROKE_SPEED[currentSettings().strokeSpeed].gap,
      strokeColor: '#22223b',
      outlineColor: '#c9d6df',
      highlightColor: '#ffb703',
      drawingColor: '#4361ee',
      drawingWidth: 26,
      charDataLoader: (_char, onLoad) => onLoad(data.hanziWriter),
    });
    writerRef.current = writer;
    const observer = new ResizeObserver(() => {
      const next = host.clientWidth;
      if (next < 1 || next === edge || writerRef.current !== writer) return;
      edge = next;
      writer.updateDimensions({ width: edge, height: edge, padding: WRITER_PADDING });
      setSurfaceSize(edge);
    });
    observer.observe(host);
    autoStart.current = setTimeout(() => playAnimation(), 250);
    return () => {
      observer.disconnect();
      clearTimeout(autoStart.current);
      writerRef.current = null;
      writer.cancelQuiz();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.char]);

  return (
    <div className="stroke-layout writing-space">
      <div className="stroke-main">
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
          <div ref={boxRef} className="writer-host" style={clayMode && phase !== 'animating' ? { visibility: 'hidden' } : undefined} />
          {clayMode && phase !== 'animating' && (
            <div style={{ position: 'absolute', inset: 0 }}>
              <ClayWrite key={`${data.char}-${clayKey}`} data={data} onMistake={showHint} onCorrectStroke={clearHint} onInstruction={setClayInstruction} onDone={(mistakes) => {
                setPhase('done'); setBurst(true);
                onWritingDone(mistakes);
              }} />
            </div>
          )}
          {phase === 'quiz' && hint && surfaceSize > 0 && (
            <div key={hint.revision} className="stroke-mistake-hint" data-testid="stroke-mistake-hint"
              data-revision={hint.revision} data-stroke={hint.stroke} data-guide="red-median" aria-hidden="true"
              style={{ animationDuration: `${guideDurationMs(data.hanziWriter.medians[hint.stroke]) + GUIDE_HOLD_MS}ms` }}
              onAnimationEnd={(e) => {
                if (e.animationName !== 'stroke-guide-hold') return;
                setHint(current => current?.revision === hint.revision ? null : current);
              }}>
              {clayMode ? (
                <svg viewBox="0 0 1024 1024" focusable="false">
                  <path className="stroke-guide-path" pathLength={1}
                    d={medianGuidePath(data.hanziWriter.medians[hint.stroke])}
                    style={{ animationDuration: `${guideDurationMs(data.hanziWriter.medians[hint.stroke])}ms` }}
                    transform="translate(0 900) scale(1 -1)" />
                </svg>
              ) : (
                <svg viewBox={`0 0 ${surfaceSize} ${surfaceSize}`} focusable="false">
                  <path className="stroke-guide-path" pathLength={1}
                    d={medianGuidePath(data.hanziWriter.medians[hint.stroke])}
                    style={{ animationDuration: `${guideDurationMs(data.hanziWriter.medians[hint.stroke])}ms` }}
                    transform={HanziWriter.getScalingTransform(surfaceSize, surfaceSize, WRITER_PADDING).transform} />
                </svg>
              )}
            </div>
          )}
          {phase === 'quiz' && <span data-testid="quiz-ready" hidden />}
          {burst && <StarBurst onDone={() => setBurst(false)} />}
        </div>
        <p className="stroke-hint" role="status">
          {phase === 'animating' && <>看筆順 {!clay && <Art id="ui/eye" alt="眼睛" decorative />}</>}
          {phase === 'quiz' && <>{clayMode ? clayInstruction || '換你捏黏土' : '換你寫寫看'} <Art id="ui/pencil" alt="鉛筆" decorative /></>}
          {phase === 'done' && <>寫完了，好棒！<Art id="ui/star" alt="金色星星" decorative /></>}
        </p>
      </div>
      <aside className={`stroke-side${lessonId.startsWith('bpmf') ? ' bpmf-side' : ''}`}>
        {lessonId.startsWith('bpmf') && (
          <div className="bpmf-rep" data-testid="bpmf-rep">
            <Art id={lessonArtId(lessonId, data.say.replace(/\[\[[^\]]*\]\]/g, ''))}
              alt={data.say.replace(/\[\[[^\]]*\]\]/g, '')} />
            <span>{memoryCard ? `${memoryCard.word} ${memoryCard.wordZhuyin.join(' ')}，${data.char}在裡面` : `${data.char}，${data.say.replace(/\[\[[^\]]*\]\]/g, '')}的${data.char}`}</span>
          </div>
        )}
        <p className="stroke-meta" data-testid="stroke-meta">
          {data.zhuyin && <span>注音：{data.zhuyin}</span>}
          {data.radical && <span>部首：{data.radical}</span>}
          <span>{data.strokeCount} 畫</span>
        </p>
        {data.otherReadings.length > 0 && (
          <div className="other-readings">
            <button
              type="button"
              className="chip-btn"
              onClick={() => setShowOther((s) => !s)}
              aria-expanded={showOther}
            >
              另一個讀音
            </button>
            {showOther &&
              data.otherReadings.map(([z, words]) => (
                <p key={z} className="other-reading-line">
                  {z}：{words.join('、')}
                </p>
              ))}
          </div>
        )}
        <div className="stroke-buttons">
          <button type="button" className="big-btn" data-testid="btn-replay" onClick={() => { say(data.say); playAnimation(); }}>
            <Art id={clay ? "ui/stage-skins/stroke-replay" : "ui/play"} alt="播放三角形" decorative /> <span>筆順</span>
          </button>
          <button
            type="button"
            className="big-btn"
            data-testid="btn-rewrite"
            onClick={() => {
              writerRef.current?.cancelQuiz();
              writerRef.current?.hideCharacter();
              setClayKey((k) => k + 1);
              startQuiz();
            }}
          >
            <Art id={clay ? "ui/stage-skins/stroke-write" : "ui/pencil"} alt="鉛筆" decorative /> <span>寫字</span>
          </button>
          <button type="button" className="big-btn" data-testid="btn-say" onClick={() => say(data.say)}>
            <Art id={clay ? "ui/stage-skins/stroke-say" : "ui/speaker"} alt="喇叭" decorative /> <span>點我聽</span>
          </button>
        </div>
      </aside>
    </div>
  );
}

// 圖檔以 .webp 入庫（public/art/bpmf-memory/），直接引用。
function MemoryCardImg({ art, alt }: { art: string; alt: string }) {
  return <img className="art-slot" data-art-id={art} src={artMediaUrl(`art/${art}.webp`)} alt={alt} draggable={false} />;
}

function makeTiles(items: RubyChar[], seed: string, rotate: boolean): Tile[] {
  const tiles = items.map((item, i) => ({
    id: `${seed}-${i}-${item.c}`,
    item,
    rotate: rotate ? ((i * 37) % 17) - 8 : 0,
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
  onStepChange,
  onBack,
  onFinish,
  onWritingDone,
}: {
  lesson: Lesson;
  data: CharData;
  step: FlowStep;
  onStepChange: (step: FlowStep) => void;
  onBack: () => void;
  onFinish: () => void;
  onWritingDone: (mistakes: number) => void;
}) {
  const [strokeDone, setStrokeDone] = useState(false);
  const [wordDone, setWordDone] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const [sentIdx, setSentIdx] = useState(0);
  const [sentPhase, setSentPhase] = useState<'show' | 'build' | 'done'>('show');
  const [burst, setBurst] = useState(false);

  // #905：拼詞與拼句同一輪連續出題，以內容去重（拼句不重出拼詞已出的詞）。
  const words = useMemo(() => dedupeQuestions(data.words, (w) => w.w), [data.words]);
  const sentences = useMemo(() => {
    const wordTexts = new Set(words.map((w) => w.w));
    return dedupeQuestions(data.sentences, (sent) => sent.text).filter((sent) => !wordTexts.has(sent.text));
  }, [data.sentences, words]);
  const word = words[wordIdx];
  const sentence = sentences[sentIdx];
  const [memorySayStatus, setMemorySayStatus] = useState('');
  const memoryCard = lesson.id.startsWith('bpmf') ? imageMemory.find((r) => r.level === lesson.id && r.symbol === data.char) : undefined;
  const canAdvance = step === 'image' ? true : step === 'stroke' ? strokeDone : step === 'word' ? !word || wordDone : !sentence || sentPhase === 'done';
  const prompt = step === 'image' ? memoryCard?.slogan : step === 'stroke' ? data.say : step === 'word' ? word?.w : sentence?.text;
  usePromptSpeech(`${lesson.id}/${data.char}/${step}/${wordIdx}/${sentIdx}`, prompt ?? '');

  const wordTiles = useMemo(() => {
    if (!word) return [];
    const distractorPool = lesson.chars
      .map((c) => c.char)
      .filter((c) => !word.w.includes(c));
    const distractor = distractorPool[(data.char.charCodeAt(0) + wordIdx) % distractorPool.length];
    const dData = lesson.chars.find((c) => c.char === distractor);
    const items = [...word.ruby];
    if (dData) items.push({ c: dData.char, z: dData.zhuyin });
    return makeTiles(items, `word-${lesson.id}-${data.char}-${word.w}`, false);
  }, [word, lesson, data.char, wordIdx]);

  const sentTiles = useMemo(() => {
    if (!sentence) return [];
    const items = sentence.ruby.filter((r) => r.z !== null || /[\u4e00-\u9fff]/.test(r.c));
    return makeTiles(items, `sent-${lesson.id}-${data.char}-${sentence.text}`, true);
  }, [sentence, lesson.id, data.char]);
  const sentSlots = useMemo(
    () =>
      sentence
        ? sentence.ruby.filter((r) => r.z !== null || /[\u4e00-\u9fff]/.test(r.c))
        : [],
    [sentence],
  );

  const next = () => {
    if (!canAdvance) return;
    stopSaying();
    window.scrollTo(0, 0);
    if (step === 'image') {
      onStepChange('stroke');
    } else if (step === 'stroke') {
      if (words.length > 0) onStepChange('word');
      else if (sentences.length > 0) onStepChange('sentence');
      else onFinish();
    } else if (step === 'word') {
      if (wordIdx + 1 < words.length) {
        setWordDone(false);
        setWordIdx(wordIdx + 1);
      }
      else if (sentences.length > 0) {
        onStepChange('sentence');
        setSentPhase('show');
      } else onFinish();
    } else {
      if (sentIdx + 1 < sentences.length) {
        setSentIdx(sentIdx + 1);
        setSentPhase('show');
      } else onFinish();
    }
  };

  const clay = step === 'stroke' && isClayLesson(lesson.id);
  const recoverTouchNext = clay && lesson.id.startsWith('bpmf');
  const touchNext = useSingleTouchActivation(recoverTouchNext && canAdvance, next);
  const clayPractice = step !== 'stroke' && isClayLesson(lesson.id);
  const stepLabel = step === 'image' ? '圖像記憶' : step === 'stroke' ? '看筆順、寫一寫' : step === 'word' ? '拼詞' : '拼句';

  return (
    <main className={`screen flow-screen flow-${step}${clay ? ' clay-stroke' : clayPractice ? ` clay-practice clay-${step}` : ''}`}>
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回上一步" data-testid="btn-flow-back" onClick={onBack}>
          <Art id={clay || clayPractice ? step === 'sentence' ? "ui/stage-skins/sentence-back" : "ui/stage-skins/back" : "ui/arrow-left"} alt="左箭頭" decorative />
        </button>
        <h1 className="map-title">
          「{data.char}」{stepLabel}
        </h1>
        <span className="flow-dots" aria-hidden>
          {(words.length > 0 || sentences.length > 0) && <>
            {memoryCard && <span className={step === 'image' ? 'dot dot-on' : 'dot'} />}
            <span className={step === 'stroke' ? 'dot dot-on' : 'dot'} />
            <span className={step === 'word' ? 'dot dot-on' : 'dot'} />
            <span className={step === 'sentence' ? 'dot dot-on' : 'dot'} />
          </>}
        </span>
      </header>

      {step === 'image' && memoryCard && (
        <section className="image-memory" data-testid="image-memory">
          <MemoryCardImg art={memoryCard.art} alt={`${memoryCard.symbol} ${picOf(memoryCard).name}圖像記憶卡`} />
          <p className="image-memory-slogan">{memoryCard.slogan}</p>
          <p className="image-memory-zhuyin" data-testid="image-memory-zhuyin">{picOf(memoryCard).name} {picOf(memoryCard).zhuyin}</p>
          <p className="image-memory-shape">{memoryCard.shape}</p>
          <button type="button" className="big-btn" data-testid="btn-memory-say" onClick={() => {
            if (!currentSettings().voice) {
              setMemorySayStatus('語音已關閉，可到設定開啟。');
              return;
            }
            setMemorySayStatus('');
            say(memoryCard.slogan, () => setMemorySayStatus('這個口訣目前無法播放。請安裝台灣國語語音，也可以直接點下一步。'));
          }}>
            <Art id="ui/speaker" decorative /> <span>點我聽口訣</span>
          </button>
          <p role="status" className="image-memory-audio-status" data-testid="memory-say-status">{memorySayStatus}</p>
        </section>
      )}

      {step === 'stroke' && <CharStroke lessonId={lesson.id} data={data} onWritingDone={(mistakes) => { setStrokeDone(true); onWritingDone(mistakes); }} clay={clay} memoryCard={memoryCard} clayMode={lesson.id.startsWith('bpmf') && new URLSearchParams(window.location.search).get('mode') !== 'trace'} />}

      {(step === 'word' || step === 'sentence') && prompt && (
        <div className="flow-prompt-audio">
          <button type="button" className="chip-btn" data-testid="btn-prompt-replay" onClick={() => say(prompt)}>
            <Art id="ui/speaker" decorative /> 點我聽
          </button>
        </div>
      )}

      {step === 'word' && memoryCard && (
        <p className="blend-hint" data-testid="blend-hint" aria-hidden="true">
          {memoryCard.slogan}・{memoryCard.shape}
        </p>
      )}

      {step === 'word' && word && (
        <section className="build-section">
          {clayPractice && <Art id="ui/stage-skins/word-art" decorative className="practice-lesson-art" />}
          <p className="build-prompt">
            把字卡拖進格子，拼出一個詞
          </p>
          <TileBoard
            key={`w-${wordIdx}`}
            slots={word.ruby}
            tiles={wordTiles}
            onComplete={() => {
              setWordDone(true);
              sayFeedback('complete', word.w);
              setBurst(true);
              celebrate('correct');
            }}
          />
          {burst && <StarBurst onDone={() => setBurst(false)} />}
        </section>
      )}

      {step === 'sentence' && sentence && (
        <section className="build-section">
          {clayPractice && sentPhase !== 'done' && <Art id="ui/stage-skins/sentence-art" decorative className="practice-lesson-art" />}
          {sentPhase === 'show' && (
            <div className="sentence-show">
              <RubyLine ruby={sentence.ruby} size={64} highlight={data.char} />
              <div className="sentence-actions">
                <button
                  type="button"
                  className="big-btn big-btn-primary"
                  data-testid="btn-scatter"
                  onClick={() => setSentPhase('build')}
                >
                  <Art id={clayPractice ? "ui/stage-skins/quiz-next" : "ui/puzzle"} alt="拼圖" decorative /> 開始拼
                </button>
              </div>
            </div>
          )}
          {sentPhase === 'build' && (
            <>
              <p className="build-prompt">把字卡拖回格子裡</p>
              <TileBoard
                key={`s-${sentIdx}`}
                slots={sentSlots}
                tiles={sentTiles}
                ghost
                slotSize={76}
                onComplete={() => {
                  setSentPhase('done');
                  sayFeedback('complete', sentence.text);
                  setBurst(true);
                  celebrate('correct');
                }}
              />
            </>
          )}
          {sentPhase === 'done' && (
            <div className="sentence-done">
              <div className="emoji-pic" data-testid="emoji-pic">
                <Art missingText={clayPractice ? "插圖準備中" : undefined} id={lessonArtId(lesson.id, sentence.art)} alt={sentence.art} />
              </div>
              <RubyLine ruby={sentence.ruby} size={56} highlight={data.char} />
            </div>
          )}
          {burst && <StarBurst onDone={() => setBurst(false)} />}
        </section>
      )}

      <footer className="flow-footer">
        <button
          type="button"
          className="big-btn big-btn-primary next-btn"
          data-testid="btn-next"
          disabled={!canAdvance}
          {...(recoverTouchNext ? touchNext : { onClick: next })}
        >
          <span>下一步</span> <Art id={clay ? "ui/stage-skins/stroke-next" : clayPractice ? "ui/stage-skins/practice-next" : "ui/arrow-right"} alt="右箭頭" decorative />
        </button>
      </footer>
    </main>
  );
}


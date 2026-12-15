import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import type { CharData, Lesson, RubyChar } from '../data/types';
import { RubyLine } from '../components/Ruby';
import { TileBoard, seededShuffle, type Tile } from '../components/TileBoard';
import { StarBurst } from '../components/Stars';
import { say, sayFeedback, stopSaying } from '../speech/say';
import { usePromptSpeech } from '../speech/usePromptSpeech';
import { Art, isArtBundled, lessonArtId } from '../art/Art';
import { STROKE_SPEED, currentSettings } from '../settings/settings';
import { MascotReaction } from '../components/MascotReaction';
import { celebrate, centerOf } from '../fx/celebrate';
import { WordCountingArt } from '../components/WordCountingArt';

export type FlowStep = 'stroke' | 'word' | 'sentence';

const WRITER_PADDING = 12;

function CharStroke({
  data,
  onWritingDone,
  alreadyWritten,
  clay,
}: {
  data: CharData;
  onWritingDone: (mistakes: number) => void;
  alreadyWritten: boolean;
  clay: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const mistakesRef = useRef(0);
  const lastSayRef = useRef(0);
  const autoStart = useRef<ReturnType<typeof setTimeout> | undefined>();
  const [phase, setPhase] = useState<'animating' | 'quiz' | 'done'>(alreadyWritten ? 'done' : 'animating');
  const [mistake, setMistake] = useState<{ stroke: number; revision: number } | null>(null);
  const mistakeRevision = useRef(0);
  const [surfaceSize, setSurfaceSize] = useState(0);
  const [burst, setBurst] = useState(false);
  const [showOther, setShowOther] = useState(false);

  const startQuiz = useCallback(() => {
    const w = writerRef.current;
    if (!w) return;
    clearTimeout(autoStart.current);
    mistakesRef.current = 0;
    setMistake(null);
    setPhase('quiz');
    w.quiz({
      // An overlay handles the hint from the first mistake without changing scoring.
      showHintAfterMisses: false,
      leniency: 1.2,
      onMistake: (strokeData) => {
        mistakesRef.current += 1;
        setMistake({ stroke: strokeData.strokeNum, revision: ++mistakeRevision.current });
        const now = Date.now();
        if (now - lastSayRef.current > 1600) {
          lastSayRef.current = now;
          sayFeedback('wrong');
        }
      },
      onCorrectStroke: () => setMistake(null),
      onComplete: () => {
        setMistake(null);
        setPhase('done');
        setBurst(true);
        celebrate('done', centerOf(boxRef.current));
        sayFeedback('correct');
        onWritingDone(mistakesRef.current);
      },
    });
  }, [onWritingDone]);

  const playAnimation = useCallback(() => {
    const w = writerRef.current;
    if (!w) return;
    clearTimeout(autoStart.current);
    w.cancelQuiz();
    setMistake(null);
    setPhase('animating');
    w.animateCharacter({
      onComplete: () => { if (writerRef.current === w) startQuiz(); },
    });
  }, [startQuiz]);

  useEffect(() => {
    const host = boxRef.current;
    if (!host) return;
    host.replaceChildren();
    const edge = host.clientWidth;
    setSurfaceSize(edge);
    const writer = HanziWriter.create(host, data.char, {
      width: edge,
      height: edge,
      padding: WRITER_PADDING,
      showOutline: true,
      showCharacter: alreadyWritten,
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
    let measured = edge;
    const observer = new ResizeObserver(() => {
      const next = host.clientWidth;
      if (next < 1 || next === measured || writerRef.current !== writer) return;
      measured = next;
      writer.updateDimensions({ width: next, height: next, padding: WRITER_PADDING });
      setSurfaceSize(next);
    });
    observer.observe(host);
    autoStart.current = alreadyWritten ? undefined : setTimeout(() => playAnimation(), 250);
    return () => {
      observer.disconnect();
      clearTimeout(autoStart.current);
      writerRef.current = null;
      writer.cancelQuiz();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.char]);

  return (
    <div className="stroke-layout">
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
          <div ref={boxRef} className="writer-host" />
          {phase === 'quiz' && mistake && surfaceSize > 0 && (
            <div
              key={mistake.revision}
              className="stroke-mistake-hint"
              data-testid="stroke-mistake-hint"
              data-revision={mistake.revision}
              aria-hidden="true"
              onAnimationEnd={() => setMistake(current => current?.revision === mistake.revision ? null : current)}
            >
              <svg viewBox={`0 0 ${surfaceSize} ${surfaceSize}`} focusable="false">
                <path
                  d={data.hanziWriter.strokes[mistake.stroke]}
                  transform={HanziWriter.getScalingTransform(surfaceSize, surfaceSize, WRITER_PADDING).transform}
                />
              </svg>
              <div className="stroke-hint-frame" />
            </div>
          )}
          {phase === 'quiz' && <span data-testid="quiz-ready" hidden />}
          {burst && <StarBurst onDone={() => setBurst(false)} />}
        </div>
        <p className="stroke-hint flow-mascot-inline" role="status">
          <span className="stroke-mascot"><MascotReaction reaction={phase === "done" ? "cheer" : mistake ? "comfort" : "idle"} /></span>
          {phase === 'animating' && <>看筆順 <Art id="ui/eye" className="stroke-step-eye" decorative /></>}
          {phase === 'quiz' && <>換你寫寫看 <Art id="ui/pencil" alt="鉛筆" decorative /></>}
          {phase === 'done' && <>寫完了，好棒！<Art id="ui/star" alt="金色星星" decorative /></>}
        </p>
      </div>
      <aside className="stroke-side">
        <div className="stroke-reference">
          <p className="stroke-meta stroke-meta-inline" data-testid="stroke-meta-inline">
            <span>注音：{data.zhuyin}</span>
            <span>部首：{data.radical}</span>
            <span className="stroke-count">{data.strokeCount} 畫</span>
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
        </div>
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

  const word = data.words[wordIdx];
  const sentence = data.sentences[sentIdx];
  const canAdvance = step === 'stroke' ? strokeDone : step === 'word' ? !word || wordDone : !sentence || sentPhase === 'done';
  const prompt = step === 'stroke' ? data.say : step === 'word' ? word?.w : sentence?.text;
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
    if (step === 'stroke') {
      if (data.words.length > 0) onStepChange('word');
      else if (data.sentences.length > 0) onStepChange('sentence');
      else onFinish();
    } else if (step === 'word') {
      if (wordIdx + 1 < data.words.length) {
        setWordDone(false);
        setWordIdx(wordIdx + 1);
      }
      else if (data.sentences.length > 0) {
        onStepChange('sentence');
        setSentPhase('show');
      } else onFinish();
    } else {
      if (sentIdx + 1 < data.sentences.length) {
        setSentIdx(sentIdx + 1);
        setSentPhase('show');
      } else onFinish();
    }
  };

  const sentenceArt = sentence ? lessonArtId(lesson.id, sentence.art) : "";
  const clay = step === 'stroke';
  const clayPractice = step !== 'stroke';
  const stepLabel = step === 'stroke' ? '看筆順、寫一寫' : step === 'word' ? '拼詞' : '拼句';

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
          <span className={step === 'stroke' ? 'dot dot-on' : 'dot'} />
          <span className={step === 'word' ? 'dot dot-on' : 'dot'} />
          <span className={step === 'sentence' ? 'dot dot-on' : 'dot'} />
        </span>
      </header>

      {step === 'stroke' && <CharStroke data={data} alreadyWritten={strokeDone} onWritingDone={(mistakes) => { setStrokeDone(true); onWritingDone(mistakes); }} clay={clay} />}

      {(step === 'word' || step === 'sentence') && prompt && (
        <div className="flow-prompt-audio">
          <button type="button" className="chip-btn" data-testid="btn-prompt-replay" onClick={() => say(prompt)}>
            <Art id="ui/speaker" decorative /> 點我聽
          </button>
        </div>
      )}

      {step === 'word' && word && (
        <section className="build-section">
          {clayPractice && <WordCountingArt word={word.w} />}
          <p className="build-prompt flow-mascot-inline">
            把字卡拖進格子，拼出一個詞
          </p>
          <TileBoard
            key={`w-${wordIdx}`}
            slots={word.ruby}
            completed={wordDone}
            hintAfter={2}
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
          {clayPractice && sentPhase !== 'done' && <Art id={lesson.id === 'k1-01' && data.char === '拍' && sentIdx === 0 ? 'ui/stage-skins/sentence-art' : isArtBundled(sentenceArt) ? sentenceArt : 'ui/stage-skins/sentence-art'} decorative className="practice-lesson-art" />}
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
              <p className="build-prompt flow-mascot-inline">把字卡拖回格子裡</p>
              <TileBoard
                key={`s-${sentIdx}`}
                slots={sentSlots}
                tiles={sentTiles}
                hintAfter={2}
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

      <footer className="flow-footer r1-learning-footer">
        {step !== 'stroke' && <Art id="ui/stage-skins/map-mascot" decorative className="r1-learning-mascot" />}
        <button
          type="button"
          className="big-btn big-btn-primary next-btn r1-orange-next" aria-label="下一步"
          data-testid="btn-next"
          disabled={!canAdvance}
          onClick={next}
        >
          <Art id="ui/stage-skins/practice-next" decorative /><span className="r1-next-label">下一步</span>
        </button>
      </footer>
    </main>
  );
}

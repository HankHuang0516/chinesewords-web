import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import type { CharData, Lesson, RubyChar } from '../data/types';
import { Ruby, RubyLine } from '../components/Ruby';
import { TileBoard, seededShuffle, type Tile } from '../components/TileBoard';
import { StarBurst } from '../components/Stars';
import { GestureGuide } from '../components/GestureGuide';
import { say, stopSaying } from '../speech/say';

export type FlowStep = 'stroke' | 'word' | 'sentence';

function writerSize(): number {
  const v = Math.min(window.innerWidth, window.innerHeight);
  return Math.max(240, Math.min(360, v - 190));
}

function CharStroke({
  data,
  guideKey,
  guideSeen,
  onGuideSeen,
  onWritingDone,
}: {
  data: CharData;
  guideKey: string;
  guideSeen: boolean;
  onGuideSeen: (guideKey: string) => void;
  onWritingDone: (mistakes: number) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const mistakesRef = useRef(0);
  const perStrokeRef = useRef<Record<number, number>>({});
  const lastSayRef = useRef(0);
  const [phase, setPhase] = useState<'animating' | 'quiz' | 'done'>('animating');
  const [flash, setFlash] = useState(false);
  const [burst, setBurst] = useState(false);
  const [showOther, setShowOther] = useState(false);
  const size = useMemo(writerSize, []);

  const startQuiz = useCallback(() => {
    const w = writerRef.current;
    if (!w) return;
    mistakesRef.current = 0;
    perStrokeRef.current = {};
    setPhase('quiz');
    w.quiz({
      showHintAfterMisses: 1,
      leniency: 1.2,
      onMistake: (strokeData) => {
        mistakesRef.current += 1;
        const n = strokeData.strokeNum;
        perStrokeRef.current[n] = (perStrokeRef.current[n] ?? 0) + 1;
        setFlash(true);
        setTimeout(() => setFlash(false), 350);
        const now = Date.now();
        if (now - lastSayRef.current > 1600) {
          lastSayRef.current = now;
          say('再試一次');
        }
        if (perStrokeRef.current[n] >= 3) {
          // 同一筆錯 3 次：示範那一筆
          writerRef.current?.highlightStroke(n);
        }
      },
      onComplete: () => {
        setPhase('done');
        setBurst(true);
        say('寫得好！');
        onWritingDone(mistakesRef.current);
      },
    });
  }, [onWritingDone]);

  const playAnimation = useCallback(() => {
    const w = writerRef.current;
    if (!w) return;
    w.cancelQuiz();
    setPhase('animating');
    say(data.say);
    w.animateCharacter({
      onComplete: () => startQuiz(),
    });
  }, [data.say, startQuiz]);

  useEffect(() => {
    if (!boxRef.current) return;
    boxRef.current.innerHTML = '';
    const writer = HanziWriter.create(boxRef.current, data.char, {
      width: size,
      height: size,
      padding: 12,
      showOutline: true,
      showCharacter: false,
      strokeAnimationSpeed: 1.6,
      delayBetweenStrokes: 260,
      strokeColor: '#22223b',
      outlineColor: '#c9d6df',
      highlightColor: '#ffb703',
      drawingColor: '#4361ee',
      drawingWidth: 26,
      charDataLoader: (_char, onLoad) => onLoad(data.hanziWriter),
    });
    writerRef.current = writer;
    const t = setTimeout(() => playAnimation(), 250);
    return () => {
      clearTimeout(t);
      writer.cancelQuiz();
      stopSaying();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.char]);

  return (
    <div className="stroke-layout">
      <div className="stroke-main">
        <div
          className={`writer-box${flash ? ' writer-flash' : ''}`}
          data-testid="writer-box"
          data-phase={phase}
          style={{ width: size, height: size }}
        >
          <div className="mizige" aria-hidden>
            <span className="mizige-h" />
            <span className="mizige-v" />
            <span className="mizige-d1" />
            <span className="mizige-d2" />
          </div>
          <div ref={boxRef} className="writer-host" />
          {phase === 'quiz' && <span data-testid="quiz-ready" hidden />}
          {burst && <StarBurst onDone={() => setBurst(false)} />}
          {phase === 'quiz' && !guideSeen && (
            <GestureGuide
              guideKey={guideKey}
              kind="trace"
              caption="跟著手指，寫第一筆"
              toSelector='[data-testid="writer-box"]'
              tracePoints={(data.hanziWriter.medians[0] ?? []).map(([x, y]) => ({
                x: (12 + (x / 1024) * (size - 24)) / size,
                y: (12 + (1 - (y + 124) / 1024) * (size - 24)) / size,
              }))}
              onSeen={onGuideSeen}
            />
          )}
        </div>
        <p className="stroke-hint" role="status">
          {phase === 'animating' && '看筆順 👀'}
          {phase === 'quiz' && '換你寫寫看 ✏️'}
          {phase === 'done' && '寫完了，好棒！⭐'}
        </p>
      </div>
      <aside className="stroke-side">
        <Ruby item={{ c: data.char, z: data.zhuyin }} size={92} />
        <p className="stroke-meta">
          部首：{data.radical}　{data.strokeCount} 畫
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
          <button type="button" className="big-btn" data-testid="btn-replay" onClick={playAnimation}>
            ▶️ 筆順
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
            ✏️ 寫字
          </button>
          <button type="button" className="big-btn" data-testid="btn-say" onClick={() => say(data.say)}>
            🔊 念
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
  guidesSeen,
  onGuideSeen,
  onStepChange,
  onBack,
  onFinish,
  onWritingDone,
}: {
  lesson: Lesson;
  data: CharData;
  step: FlowStep;
  guidesSeen: Record<string, boolean>;
  onGuideSeen: (guideKey: string) => void;
  onStepChange: (step: FlowStep) => void;
  onBack: () => void;
  onFinish: () => void;
  onWritingDone: (mistakes: number) => void;
}) {
  const [wordIdx, setWordIdx] = useState(0);
  const [sentIdx, setSentIdx] = useState(0);
  const [sentPhase, setSentPhase] = useState<'show' | 'build' | 'done'>('show');
  const [burst, setBurst] = useState(false);

  const word = data.words[wordIdx];
  const sentence = data.sentences[sentIdx];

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
    stopSaying();
    if (step === 'stroke') {
      if (data.words.length > 0) onStepChange('word');
      else if (data.sentences.length > 0) onStepChange('sentence');
      else onFinish();
    } else if (step === 'word') {
      if (wordIdx + 1 < data.words.length) setWordIdx(wordIdx + 1);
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

  useEffect(() => {
    if (step === 'sentence' && sentPhase === 'show' && sentence) {
      say(sentence.text);
    }
  }, [step, sentPhase, sentence]);

  const stepLabel = step === 'stroke' ? '看筆順、寫一寫' : step === 'word' ? '拼詞' : '拼句';

  return (
    <main className="screen flow-screen">
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回上一步" data-testid="btn-flow-back" onClick={onBack}>
          ⬅️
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

      {step === 'stroke' && (
        <CharStroke
          data={data}
          guideKey={`stroke:${lesson.id}:${data.char}`}
          guideSeen={Boolean(guidesSeen[`stroke:${lesson.id}:${data.char}`])}
          onGuideSeen={onGuideSeen}
          onWritingDone={onWritingDone}
        />
      )}

      {step === 'word' && word && (
        <section className="build-section">
          <p className="build-prompt">
            把字卡拖進格子，拼出一個詞
            <button type="button" className="chip-btn" onClick={() => say(word.w)}>
              🔊 聽聽看
            </button>
          </p>
          <TileBoard
            key={`w-${wordIdx}`}
            slots={word.ruby}
            tiles={wordTiles}
            onComplete={() => {
              say(word.w);
              setBurst(true);
            }}
          />
          {burst && <StarBurst onDone={() => setBurst(false)} />}
          {!guidesSeen[`word:${lesson.id}:${data.char}`] && (
            <GestureGuide
              guideKey={`word:${lesson.id}:${data.char}`}
              kind="drag"
              caption="把字卡拖進格子"
              fromSelector=".tray"
              toSelector='[data-testid="slot"][data-index="0"]'
              ghostLabel="？"
              onSeen={onGuideSeen}
            />
          )}
        </section>
      )}

      {step === 'sentence' && sentence && (
        <section className="build-section">
          {sentPhase === 'show' && (
            <div className="sentence-show">
              <RubyLine ruby={sentence.ruby} size={64} highlight={data.char} />
              <div className="sentence-actions">
                <button type="button" className="big-btn" onClick={() => say(sentence.text)}>
                  🔊 念一次
                </button>
                <button
                  type="button"
                  className="big-btn big-btn-primary"
                  data-testid="btn-scatter"
                  onClick={() => setSentPhase('build')}
                >
                  🧩 開始拼
                </button>
              </div>
              {!guidesSeen[`sentence:${lesson.id}:${data.char}`] && (
                <GestureGuide
                  guideKey={`sentence:${lesson.id}:${data.char}`}
                  kind="tap"
                  caption="點開始拼"
                  toSelector='[data-testid="btn-scatter"]'
                  onSeen={onGuideSeen}
                />
              )}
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
                  say(sentence.text);
                  setBurst(true);
                }}
              />
              {!guidesSeen[`sentence-build:${lesson.id}:${data.char}`] && (
                <GestureGuide
                  guideKey={`sentence-build:${lesson.id}:${data.char}`}
                  kind="drag"
                  caption="把字卡拖回格子裡"
                  fromSelector=".tray"
                  toSelector='[data-testid="slot"][data-index="0"]'
                  ghostLabel="？"
                  onSeen={onGuideSeen}
                />
              )}
            </>
          )}
          {sentPhase === 'done' && (
            <div className="sentence-done">
              <div className="emoji-pic" data-testid="emoji-pic" aria-hidden>
                {sentence.pic}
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
          onClick={next}
        >
          下一步 ➡️
        </button>
      </footer>
    </main>
  );
}

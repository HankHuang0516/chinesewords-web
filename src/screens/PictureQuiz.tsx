import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lesson } from '../data/types';
import { pictureQuizQuestions, repWord, unambiguousOthers } from '../data/picture-quiz';
import { Art, ArtStars, lessonArtId } from '../art/Art';
import { YuanyuanFigure } from '../components/YuanyuanFigure';
import { say, sayFeedback, stopSaying } from '../speech/say';
import { CompanionBubble, useCompanionLine } from '../components/CompanionBubble';
import { seededShuffle } from '../components/TileBoard';
import { StarBurst } from '../components/Stars';
import { celebrate } from '../fx/celebrate';
import './picture-quiz.css';

/**
 * 圖卡複習（看板 #53）：看圖找符號、符號找圖交替出題。
 * 選項只出已學過（本組）的符號，答錯不扣心、正確的發光。
 */
export function PictureQuiz({ lesson, groupIndex, onBack, onFinish, onNext }: {
  lesson: Lesson;
  groupIndex: number;
  onBack: () => void;
  onFinish: (result: { stars: number; mistakes: { itemIndex: number; chose: string }[] }) => void;
  /** 下一站（地圖站點順序）；null＝最後一站或未解鎖，右鈕明寫回地圖。 */
  onNext?: (() => void) | null;
}) {
  const questions = useMemo(() => pictureQuizQuestions(lesson, groupIndex), [lesson, groupIndex]);
  const chars = useMemo(() => questions.filter(q => q.kind === 'pic-to-sym').map(q => q.target), [questions]);
  // React state is batched: two clicks in one turn may see the same old state.
  // Reserve the answer/advance synchronously so a round emits one result.
  const phaseRef = useRef<'answer' | 'solved' | 'advancing' | 'finished' | 'leaving'>('answer');
  const [idx, setIdx] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  // 還沒作答不說「沒關係」：先說帶題目的話，選錯後才換提示（看板 #963）
  const promptLine = useCompanionLine('prompt');
  const hintLine = useCompanionLine('hint');
  const correctLine = useCompanionLine('correct');
  const [solved, setSolved] = useState(false);
  const [mistakes, setMistakes] = useState<{ itemIndex: number; chose: string }[]>([]);
  const [burst, setBurst] = useState(false);
  const [finished, setFinished] = useState(false);
  const q = questions[idx];
  const options = useMemo(
    () => {
      if (!q) return [];
      // #770：排除完整注音含目標符號／符號在目標例詞裡的干擾選項（如目標ㄚ時的大象ㄉㄚˋ、ㄧ）。
      const others = seededShuffle(unambiguousOthers(chars, q.target),
        `picquiz-others-${lesson.id}-${groupIndex}-${idx}`).slice(0, 2);
      return seededShuffle([q.target, ...others], `picquiz-${lesson.id}-${groupIndex}-${idx}`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson.id, groupIndex, idx],
  );

  useEffect(() => {
    if (!q) return;
    phaseRef.current = 'answer';
    setWrong([]);
    setSolved(false);
    say(q.kind === 'sym-to-pic'
      ? (q.target.say.match(/\[\[[^\]]*\]\]/)?.[0] ?? q.target.char)
      : repWord(q.target.say));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  if (!q) return null;
  const word = repWord(q.target.say);
  const stars = mistakes.length === 0 ? 3 : mistakes.length <= 2 ? 2 : 1;
  const retry = () => {
    if (phaseRef.current !== 'finished') return;
    phaseRef.current = 'answer';
    stopSaying();
    window.scrollTo(0, 0);
    setIdx(0);
    setWrong([]);
    setSolved(false);
    setMistakes([]);
    setBurst(false);
    setFinished(false);
  };
  const leaveFinished = (leave: () => void) => {
    if (phaseRef.current !== 'finished') return;
    phaseRef.current = 'leaving';
    leave();
  };
  if (finished) {
    return (
      <main className="screen flow-screen picture-quiz">
        <header className="topbar">
          <button type="button" className="round-btn" aria-label="回地圖" data-testid="btn-picquiz-back" onClick={() => leaveFinished(onBack)}>
            <Art id="ui/stage-skins/back" alt="左箭頭" decorative />
          </button>
          <h1 className="map-title">圖卡複習</h1>
          <span className="flow-dots" aria-hidden>{questions.length} / {questions.length}</span>
        </header>
        <section className="quiz-body quiz-finished" data-testid="picquiz-finished">
          <YuanyuanFigure size={104} action="celebrate" />
          <p className="big-message">這一關完成了！</p>
          <div className="quiz-stars" data-testid="picquiz-stars" data-stars={stars} aria-label={`得到 ${stars} 顆星`}>
            <ArtStars count={stars} empty={3 - stars} />
          </div>
          <div className="quiz-finished-actions">
            <button type="button" className="big-btn" data-testid="btn-picquiz-retry" onClick={retry}>
              再玩一次
            </button>
            {onNext ? (
              <button type="button" className="big-btn big-btn-primary next-btn" data-testid="btn-next-level" onClick={() => leaveFinished(onNext)}>
                下一關 <Art id="ui/stage-skins/quiz-next" alt="右箭頭" decorative />
              </button>
            ) : (
              <button type="button" className="big-btn big-btn-primary next-btn" data-testid="btn-back-map" onClick={() => leaveFinished(onBack)}>
                回地圖 <Art id="ui/map" alt="地圖" decorative />
              </button>
            )}
          </div>
          {!onNext && <p className="finished-last-note">這是最後一關了，回地圖選下一課。</p>}
        </section>
        {burst && <StarBurst onDone={() => setBurst(false)} />}
      </main>
    );
  }

  const pick = (c: string) => {
    if (phaseRef.current !== 'answer') return;
    if (c === q.target.char) {
      phaseRef.current = 'solved';
      setSolved(true);
      setBurst(true);
      celebrate('correct');
      sayFeedback('correct', `答對了！${word}的${q.target.char}`);
    } else {
      setMistakes((m) => [...m, { itemIndex: idx, chose: c }]);
      setWrong((w) => (w.includes(c) ? w : [...w, c]));
      sayFeedback('wrong', '再看一看，想一想');
    }
  };

  const next = () => {
    if (phaseRef.current !== 'solved') return;
    phaseRef.current = idx + 1 < questions.length ? 'advancing' : 'finished';
    stopSaying();
    if (idx + 1 < questions.length) setIdx(idx + 1);
    else {
      // 看板 #985：完成先停在完成畫面（左再玩一次、右下一關），不直接回地圖找下一站。
      onFinish({ stars, mistakes });
      setFinished(true);
      setBurst(true);
      celebrate('finish');
      sayFeedback('complete', `圖卡複習做完了，得到 ${stars} 顆星星！`);
    }
  };

  return (
    <main className="screen flow-screen picture-quiz">
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回上一步" data-testid="btn-picquiz-back" onClick={onBack}>
          <Art id="ui/stage-skins/back" alt="左箭頭" decorative />
        </button>
        <h1 className="map-title">圖卡複習</h1>
        <span className="flow-dots" aria-hidden>{idx + 1} / {questions.length}</span>
      </header>

      <p className="build-prompt">
        {q.kind === 'pic-to-sym' ? `這是${word}，哪一個是${word}的符號？` : `聽一聽，哪一張圖是這個符號的圖？`}
        <button type="button" className="chip-btn" data-testid="btn-picquiz-replay" onClick={() => say(q.kind === 'sym-to-pic'
          ? (q.target.say.match(/\[\[[^\]]*\]\]/)?.[0] ?? q.target.char)
          : repWord(q.target.say))}>
          <Art id="ui/speaker" decorative /> 點我聽
        </button>
      </p>

      <CompanionBubble line={solved ? correctLine : wrong.length > 0 ? hintLine : promptLine} testId="picquiz-hint"
        action={solved ? 'celebrate' : wrong.length > 0 ? 'encourage' : undefined} />
      {q.kind === 'pic-to-sym' ? (
        <div className="picquiz-target" data-testid="picquiz-target">
          <Art id={lessonArtId(lesson.id, word)} alt={word} />
          <span className="picquiz-word">{word}</span>
        </div>
      ) : (
        <div className="picquiz-target" data-testid="picquiz-target">
          <span className="picquiz-symbol">{q.target.char}</span>
        </div>
      )}

      <div className="picquiz-options">
        {options.map((c) => {
          const isRight = c.char === q.target.char;
          const state = (solved || wrong.length > 0) && isRight ? ' is-right' : wrong.includes(c.char) ? ' is-wrong' : '';
          return (
            <button
              key={c.char}
              type="button"
              className={`picquiz-option${state}`}
              data-testid="picquiz-option"
              data-char={c.char}
              aria-label={q.kind === 'pic-to-sym' ? c.char : repWord(c.say)}
              onClick={() => pick(c.char)}
            >
              {q.kind === 'pic-to-sym'
                ? <span className="picquiz-option-symbol">{c.char}</span>
                : <Art id={lessonArtId(lesson.id, repWord(c.say))} alt={repWord(c.say)} />}
            </button>
          );
        })}
      </div>

      {burst && <StarBurst onDone={() => setBurst(false)} />}
      <footer className="flow-footer">
        <button type="button" className="big-btn big-btn-primary next-btn" data-testid="btn-picquiz-next" disabled={!solved} onClick={next}>
          <span>{idx + 1 < questions.length ? '下一題' : '完成'}</span>
        </button>
      </footer>
    </main>
  );
}

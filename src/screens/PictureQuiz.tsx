import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lesson } from '../data/types';
import type { QuizMistakeInput } from '../progress/progress';
import { pictureQuizOptions, pictureQuizQuestions, repWord } from '../data/picture-quiz';
import { Art, ArtStars, lessonArtId } from '../art/Art';
import { YuanyuanFigure } from '../components/YuanyuanFigure';
import { whenPortraitReady } from '../support/phone-sideways';
import { preparePromptSpeech, say, sayFeedback, stopSaying } from '../speech/say';
import { currentSettings, useSettings } from '../settings/settings';
import { CompanionBubble, useCompanionLine } from '../components/CompanionBubble';
import { StarBurst } from '../components/Stars';
import { celebrate } from '../fx/celebrate';
import './picture-quiz.css';

/**
 * 圖卡複習（看板 #53）：看圖找符號、符號找圖交替出題。
 * 選項只出已學過的符號：先用本組的，不夠 3 個才從前面關卡補。答錯不扣心、正確的發光。
 */
export function PictureQuiz({ lesson, groupIndex, onBack, onFinish, onNext }: {
  lesson: Lesson;
  groupIndex: number;
  onBack: () => void;
  onFinish: (result: { stars: number; mistakes: QuizMistakeInput[] }) => void;
  /** 下一站（地圖站點順序）；null＝最後一站或未解鎖，右鈕明寫回地圖。 */
  onNext?: (() => void) | null;
}) {
  const questions = useMemo(() => pictureQuizQuestions(lesson, groupIndex), [lesson, groupIndex]);
  // React state is batched: two clicks in one turn may see the same old state.
  // Reserve the answer/advance synchronously so a round emits one result.
  const phaseRef = useRef<'answer' | 'solved' | 'advancing' | 'finished' | 'leaving'>('answer');
  const cancelPrompt = useRef<() => void>(() => {});
  const { voice } = useSettings();
  const [idx, setIdx] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  // 還沒作答不說「沒關係」：先說帶題目的話，選錯後才換提示（看板 #963）
  const promptLine = useCompanionLine('prompt');
  const hintLine = useCompanionLine('hint');
  const correctLine = useCompanionLine('correct');
  const [solved, setSolved] = useState(false);
  const [mistakes, setMistakes] = useState<QuizMistakeInput[]>([]);
  const [burst, setBurst] = useState(false);
  const [finished, setFinished] = useState(false);
  const q = questions[idx];
  const options = useMemo(
    () => pictureQuizOptions(lesson, groupIndex, idx),
    [lesson, groupIndex, idx],
  );

  useEffect(() => {
    if (!q) return;
    phaseRef.current = 'answer';
    setWrong([]);
    setSolved(false);
    const text = q.kind === 'sym-to-pic'
      ? (q.target.say.match(/\[\[[^\]]*\]\]/)?.[0] ?? q.target.char)
      : repWord(q.target.say);
    // A cold word recording can still be downloading when the phone turns
    // upright. Don't hand it off until ready, or another rotation could cancel
    // the audio before the first word ever starts.
    // A silent entry must not register an automatic prompt for a later
    // voice-on or portrait transition. Only the next question or replay may read.
    if (!currentSettings().voice) { cancelPrompt.current = () => {}; return; }
    const preparation = preparePromptSpeech(text);
    const cancel = whenPortraitReady(() => {
      if (phaseRef.current !== 'answer' || !currentSettings().voice) return;
      say(text);
    }, preparation);
    cancelPrompt.current = cancel;
    return cancel;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  useEffect(() => {
    // stopSaying() also runs at the App level, but it cannot cancel a
    // portrait handoff that hasn't called say() yet.
    if (!voice) cancelPrompt.current();
  }, [voice]);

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
    cancelPrompt.current();
    if (c === q.target.char) {
      phaseRef.current = 'solved';
      setSolved(true);
      setBurst(true);
      celebrate('correct');
      sayFeedback('correct', `答對了！${word}的${q.target.char}`);
    } else {
      const choseLabel = q.kind === 'pic-to-sym' ? c : options.find(option => option.char === c)?.word ?? c;
      setMistakes((m) => [...m, {
        itemIndex: idx,
        chose: c,
        pictureQuestion: { kind: q.kind, targetSymbol: q.target.char, targetWord: word, choseLabel },
      }]);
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
        <button type="button" className="chip-btn" data-testid="btn-picquiz-replay" onClick={() => { cancelPrompt.current(); say(q.kind === 'sym-to-pic'
          ? (q.target.say.match(/\[\[[^\]]*\]\]/)?.[0] ?? q.target.char)
          : repWord(q.target.say)); }}>
          <Art id="ui/speaker" decorative /> 點我聽
        </button>
      </p>

      <CompanionBubble line={solved ? correctLine : wrong.length > 0 ? hintLine : promptLine} testId="picquiz-hint"
        action={solved ? 'celebrate' : wrong.length > 0 ? 'encourage' : undefined} />
      {q.kind === 'pic-to-sym' ? (
        <div className="picquiz-target" data-testid="picquiz-target">
          <Art id={lessonArtId(lesson.id, word)} alt={word} retainPrevious={false} />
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
              aria-label={q.kind === 'pic-to-sym' ? c.char : c.word}
              onClick={() => pick(c.char)}
            >
              {q.kind === 'pic-to-sym'
                ? <span className="picquiz-option-symbol">{c.char}</span>
                : <Art id={lessonArtId(c.level, c.word)} alt={c.word} />}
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

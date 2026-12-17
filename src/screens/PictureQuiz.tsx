import { useEffect, useMemo, useState } from 'react';
import type { Lesson } from '../data/types';
import { Art, lessonArtId } from '../art/Art';
import { say, sayFeedback, stopSaying } from '../speech/say';
import { CompanionBubble, useCompanionLine } from '../components/CompanionBubble';
import { seededShuffle } from '../components/TileBoard';
import { StarBurst } from '../components/Stars';
import { celebrate } from '../fx/celebrate';
import './picture-quiz.css';

/** 代表詞：say 是「[[audio/...]]爸爸」，去掉音檔標記就是詞。 */
export const repWord = (sayText: string): string => sayText.replace(/\[\[[^\]]*\]\]/g, '');

/**
 * 圖卡複習（看板 #53）：看圖找符號、符號找圖交替出題。
 * 選項只出已學過（本組）的符號，答錯不扣心、正確的發光。
 */
export function PictureQuiz({ lesson, groupIndex, onBack, onFinish }: {
  lesson: Lesson;
  groupIndex: number;
  onBack: () => void;
  onFinish: (result: { stars: number; mistakes: { itemIndex: number; chose: string }[] }) => void;
}) {
  const group = lesson.groups[groupIndex] ?? [];
  const chars = group
    .map((c) => lesson.chars.find((x) => x.char === c))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  // 每個符號兩題：先看圖找符號，再符號找圖
  const questions = useMemo(
    () => chars.flatMap((c) => [
      { kind: 'pic-to-sym' as const, target: c },
      { kind: 'sym-to-pic' as const, target: c },
    ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson.id, groupIndex],
  );
  const [idx, setIdx] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const hintLine = useCompanionLine('hint');
  const [solved, setSolved] = useState(false);
  const [mistakes, setMistakes] = useState<{ itemIndex: number; chose: string }[]>([]);
  const [burst, setBurst] = useState(false);
  const q = questions[idx];
  const options = useMemo(
    () => {
      if (!q) return [];
      const others = seededShuffle(chars.filter((c) => c.char !== q.target.char),
        `picquiz-others-${lesson.id}-${groupIndex}-${idx}`).slice(0, 2);
      return seededShuffle([q.target, ...others], `picquiz-${lesson.id}-${groupIndex}-${idx}`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson.id, groupIndex, idx],
  );

  useEffect(() => {
    if (!q) return;
    setWrong([]);
    setSolved(false);
    say(q.kind === 'sym-to-pic'
      ? (q.target.say.match(/\[\[[^\]]*\]\]/)?.[0] ?? q.target.char)
      : repWord(q.target.say));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  if (!q) return null;
  const word = repWord(q.target.say);

  const pick = (c: string) => {
    if (solved) return;
    if (c === q.target.char) {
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
    stopSaying();
    if (idx + 1 < questions.length) setIdx(idx + 1);
    else {
      onFinish({ stars: mistakes.length === 0 ? 3 : mistakes.length <= 2 ? 2 : 1, mistakes });
      onBack();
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

      <CompanionBubble line={hintLine} testId="picquiz-hint"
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

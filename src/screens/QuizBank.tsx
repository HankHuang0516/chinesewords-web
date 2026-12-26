import { Fragment, useMemo, useRef, useState } from 'react';
import type { Lesson } from '../data/types';
import { choicePieces, quizBankChoices } from '../data/quiz-bank';
import { questionSequence } from '../data/question-sequence';
import { quizBankSpeech } from '../speech/quiz-bank-speech';
import { say, sayFeedback, sayWrongCard, stopSaying } from '../speech/say';
import { usePreloadWrongCards, wrongCardTarget, type WrongCardTarget } from '../speech/wrong-cards';
import { Art, ScreenBg } from '../art/Art';
import { MascotReaction } from '../components/MascotReaction';
import './quiz-bank.css';

// 看板 #982：按「下一關」離開後按返回，回到完成畫面；重做／回地圖清掉。
let pendingReturnKey: string | null = null;

// 地圖主動開始一輪，不是返回上一次完成。
export function clearQuizBankReturn() { pendingReturnKey = null; }

/** 看板 #637：題庫挑戰。quizBank 全部題目逐題作答，不計星、不動小測驗進度。 */
export function QuizBank({ lesson, onBack, onNextStage }: { lesson: Lesson; onBack: () => void; onNextStage?: () => void }) {
  // #905：題庫同一輪 exact 同題只留一筆、同題幹重排不相鄰。
  const bank = useMemo(
    () => questionSequence(lesson.quizBank ?? [], (i) => `${i.stem}|${i.answer}`, (i) => i.stem),
    [lesson.quizBank],
  );
  const [itemIdx, setItemIdx] = useState(0);
  const [phase, setPhase] = useState<'answer' | 'correct' | 'finished'>(pendingReturnKey === lesson.id ? 'finished' : 'answer');
  // Block a second action before React has committed the new question/result.
  const phaseRef = useRef<'answer' | 'correct' | 'finished' | 'leaving'>(phase);
  const [wrong, setWrong] = useState<string | null>(null);
  const item = bank[itemIdx];
  const choices = useMemo(
    () => (item ? quizBankChoices(lesson, item) : []),
    [lesson, item],
  );
  // 單字用題目上的注音（沒有就用本課的）找同讀音錄音；詞、句、注音選項用選項文字找。
  const targetOf = (choice: string): WrongCardTarget => [...choice].length === 1
    ? wrongCardTarget(lesson.chars, choice, item?.ruby?.find((r) => r.c === choice)?.z ?? lesson.chars.find((c) => c.char === choice)?.zhuyin)
    : { char: choice };
  usePreloadWrongCards(`${lesson.id}/bank/${item?.id}`, choices.filter((c) => [...c].length === 1).map(targetOf));

  if (!bank.length || !item) {
    return (
      <main className="screen center-screen">
        <p className="big-message">這一課沒有題庫</p>
        <button type="button" className="big-btn" data-ui="secondary-btn" onClick={onBack}>
          回地圖
        </button>
      </main>
    );
  }

  const choose = (choice: string) => {
    if (phaseRef.current !== 'answer') return;
    if (choice === item.answer) {
      phaseRef.current = 'correct';
      setWrong(null);
      setPhase('correct');
      stopSaying(); // 選對立即取消選錯查詢票，舊查詢回來不出聲（Dot 複審）
      sayFeedback('correct');
    } else {
      setWrong(choice);
      // 看板 #1060 Dot 退回：題庫挑戰選錯也要三段「這個是＋字卡錄音＋重試詞」，
      // 與小測驗／拼詞／拼句同一入口；單字用本課字卡 say，非單字選項用選項文字查錄音，
      // 缺錄音照 Mac 定案只念重試詞，不用裝置 TTS 冒充。
      sayWrongCard([...choice].length === 1 ? targetOf(choice) : choice);
    }
  };

  const next = () => {
    if (phaseRef.current !== 'correct') return;
    phaseRef.current = itemIdx + 1 < bank.length ? 'answer' : 'finished';
    stopSaying();
    window.scrollTo(0, 0);
    if (itemIdx + 1 < bank.length) {
      setItemIdx(itemIdx + 1);
      setPhase('answer');
    } else {
      setPhase('finished');
      sayFeedback('complete');
    }
  };

  return (
    <main className="screen flow-screen quiz-screen quiz-bank-screen">
      <ScreenBg screen={phase === 'finished' ? 'quiz-result' : 'quiz'} />
      <header className="topbar">
        <button type="button" className="round-btn" data-ui="icon-btn" aria-label="回地圖" onClick={() => {
          if (phase === 'finished') {
            if (phaseRef.current !== 'finished') return;
            phaseRef.current = 'leaving';
          }
          pendingReturnKey = null; stopSaying(); onBack();
        }}>
          <Art id="ui/stage-skins/back" alt="左箭頭" decorative />
        </button>
        <h1 className="map-title">題庫挑戰</h1>
        <span className="topbar-spacer" />
      </header>
      {phase === 'finished' ? (
        <section className="quiz-body quiz-finished" data-testid="quiz-bank-finished">
          <h2 className="big-message">題庫挑戰做完了！</h2>
          <p className="quiz-bank-count">共 {bank.length} 題</p>
          {/* 看板 #982：與小測驗完成畫面一致，左邊重做、右邊下一關；
              沒有下一關／未解鎖時右鈕明寫回地圖。 */}
          <div className="quiz-result-controls">
            <button type="button" className="big-btn big-btn-primary next-btn" data-ui="next-btn" data-testid="btn-bank-replay"
              onClick={() => {
                if (phaseRef.current !== 'finished') return;
                phaseRef.current = 'answer';
                pendingReturnKey = null; stopSaying(); window.scrollTo(0, 0); setWrong(null); setItemIdx(0); setPhase('answer');
              }}>
              <Art id="ui/stage-skins/quiz-result-replay-r2" decorative /><span>再玩一次</span>
            </button>
            {onNextStage ? (
              <button type="button" className="big-btn big-btn-primary next-btn" data-ui="next-btn" data-testid="btn-bank-next-stage" onClick={() => {
                if (phaseRef.current !== 'finished') return;
                phaseRef.current = 'leaving';
                pendingReturnKey = lesson.id; stopSaying(); onNextStage();
              }}>
                <Art id="ui/stage-skins/practice-next" decorative /><span>下一關</span>
              </button>
            ) : (
              <button type="button" className="big-btn big-btn-primary next-btn" data-ui="next-btn" data-testid="btn-bank-back-map" onClick={() => {
                if (phaseRef.current !== 'finished') return;
                phaseRef.current = 'leaving';
                pendingReturnKey = null; stopSaying(); onBack();
              }}>
                <Art id="ui/stage-skins/back" decorative /><span>回地圖</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="quiz-body">
          <p className="quiz-progress" data-testid="quiz-bank-progress">
            <span className="quiz-question-count">
              第 {itemIdx + 1} 題／共 {bank.length} 題・{item.type}
            </span>
          </p>
          <p className="quiz-bank-stem" data-testid="quiz-bank-stem">{item.stem}</p>
          <div className="quiz-bank-choices">
            {choices.map((choice) => (
              <button
                key={choice}
                type="button"
                className={`big-btn quiz-bank-choice${wrong === choice ? ' quiz-bank-choice-wrong' : ''}${phase === 'correct' && choice === item.answer ? ' quiz-bank-choice-correct' : ''}`}
                data-ui="choice"
                data-testid="quiz-bank-choice"
                disabled={phase === 'correct'}
                onClick={() => choose(choice)}
              >
                {choicePieces(item.stem, choice).map((piece, i) => <Fragment key={i}>{i > 0 && <wbr />}{piece}</Fragment>)}
              </button>
            ))}
          </div>
          <div className="quiz-correct">
            {phase === 'correct' ? (
              <div className="quiz-answer-celebration">
                <MascotReaction reaction="cheer" />
                <p className="quiz-correct-text" role="status">答對了！</p>
              </div>
            ) : wrong ? (
              <p className="build-prompt" role="status" data-testid="quiz-bank-feedback">
                差一點，再想想看！
              </p>
            ) : (
              <p className="build-prompt" role="status">選出正確的答案</p>
            )}
            <div className="quiz-actions">
              <button type="button" className="chip-btn" data-ui="chip" data-testid="btn-bank-say" onClick={() => say(quizBankSpeech(item))}>
                <Art id="ui/speaker" decorative /> 點我聽
              </button>
              <button
                type="button"
                className="big-btn big-btn-primary next-btn"
                data-ui="next-btn"
                data-testid="btn-bank-next"
                disabled={phase !== 'correct'}
                onClick={next}
              >
                <span>{itemIdx + 1 < bank.length ? '下一題' : '完成'}</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  ADVANCED_VOICE_TEXT, answerAdvanced, starsForCorrect,
  type AdvancedAnswerState, type AdvancedLevel, type AdvancedQuestion,
} from '../data/advanced';
import type { QuizMistakeInput } from '../progress/progress';
import { sayRecordingSequence, stopSaying, type RecordingPart } from '../speech/say';
import { Art, ArtStars } from '../art/Art';
import { Hearts } from '../components/Hearts';

const SYM_AUDIO: Record<string, string> = {
  'ㄓ': 'zh', 'ㄔ': 'ch', 'ㄕ': 'sh', 'ㄖ': 'r', 'ㄗ': 'z', 'ㄘ': 'c', 'ㄙ': 's',
};

/** 播題目語音：共用問法＋目標詞皆只播老師錄音，查不到回報語音故障（不扣心、不以 TTS 代替）。 */
function playQuestion(question: AdvancedQuestion, onUnavailable: () => void) {
  const parts: RecordingPart[] = [];
  const prompt = ADVANCED_VOICE_TEXT[question.promptVoiceId];
  if (prompt) parts.push({ kind: 'recording', text: prompt });
  if (question.targetVoiceId.startsWith('SYM-')) {
    const key = SYM_AUDIO[question.targetVoiceId.slice(4)];
    if (key) parts.push({ kind: 'clip', path: `audio/bpmf/sym-${key}.mp3` });
    else onUnavailable();
  } else {
    parts.push({ kind: 'recording', text: ADVANCED_VOICE_TEXT[question.targetVoiceId] ?? question.target });
  }
  // 問法播完才播目標，不互相取消。
  sayRecordingSequence(parts, onUnavailable);
}

/** 11–20 關遊玩畫面（看板卡 1632）：示範不扣心、提示階梯、魔王兩輪、完成記星與錯題快照。 */
export function AdvancedQuiz({ level, onBack, onStart, onFinish }: {
  level: AdvancedLevel;
  onBack: () => void;
  onStart: () => void;
  onFinish: (stars: number, mistakes: QuizMistakeInput[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const [state, setState] = useState<AdvancedAnswerState>({ hearts: 5, correct: 0, mistakes: [], hint: 0 });
  const [voiceFailed, setVoiceFailed] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [done, setDone] = useState<number | null>(null);
  // 答對跟讀接播期間停用「再聽一次」：replay 會 stopSaying 取消跟讀串，
  // 舊串 onEnd 永遠不呼叫就卡住（看板卡 1632 muse-14 未解釋 1）。
  const [advancing, setAdvancing] = useState(false);
  const mistakesRef = useRef<QuizMistakeInput[]>([]);
  const startedRef = useRef(false);
  const advancingRef = useRef(false);
  const question = level.questions[index];

  useEffect(() => {
    if (!startedRef.current) { startedRef.current = true; onStart(); }
  }, [onStart]);
  useEffect(() => () => stopSaying(), []);
  useEffect(() => {
    advancingRef.current = false;
    setAdvancing(false);
    setVoiceFailed(false);
    setFeedback(question?.demo ? '示範題，聽聽看' : '');
    if (question) playQuestion(question, () => setVoiceFailed(true));
    // 只在換題時播
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  if (done !== null) {
    return (
      <main className="screen center-screen" data-testid="advanced-done">
        <h2>第 {level.lesson} 關完成</h2>
        <ArtStars count={done} empty={3 - done} />
        <button type="button" className="big-btn big-btn-primary" onClick={onBack}>回首頁</button>
      </main>
    );
  }
  if (!question) return null;

  const choose = (optionId: string) => {
    if (advancingRef.current) return;
    const result = answerAdvanced(state, question, optionId, voiceFailed);
    setState(result.state);
    if (!result.correct) {
      if (!question.demo) {
        mistakesRef.current.push({
          itemIndex: index, chose: optionId, questionId: question.id,
          target: question.target, contentVersion: 'bpmf-advanced-11-20-v1',
        });
      }
      setFeedback(result.state.hint >= 2
        ? `再聽一次，是「${question.target}」${question.zhuyin}`
        : '再試試看');
      playQuestion(question, () => setVoiceFailed(true));
      return;
    }
    advancingRef.current = true;
    setAdvancing(true);
    const advance = () => {
      if (index + 1 >= level.questions.length) {
        const stars = starsForCorrect(result.state.correct);
        onFinish(stars, mistakesRef.current);
        setDone(stars);
      } else {
        setIndex(index + 1);
      }
    };
    // 14 關跟讀：答對依序播調名＋跟著念一次（P06／T14 老師錄音），播完才進下一題，
    // 不被下一題問法取消。
    if (question.toneNameVoiceId && question.followVoiceId) {
      const toneName = ADVANCED_VOICE_TEXT[question.toneNameVoiceId];
      const follow = ADVANCED_VOICE_TEXT[question.followVoiceId];
      const parts: RecordingPart[] = [];
      if (toneName) parts.push({ kind: 'recording', text: toneName });
      if (follow) parts.push({ kind: 'recording', text: follow });
      setFeedback('跟著念一次');
      sayRecordingSequence(parts, () => setVoiceFailed(true), advance);
    } else {
      advance();
    }
  };

  return (
    <main className="screen advanced-quiz" data-testid="advanced-quiz">
      <header className="advanced-quiz-head">
        <button type="button" className="big-btn" onClick={onBack}>
          <Art id="ui/stage-skins/back" decorative /> 返回
        </button>
        <h2>第 {level.lesson} 關 {level.title}</h2>
        <Hearts left={state.hearts} />
      </header>
      <p data-testid="advanced-progress">
        {question.round ? `第 ${question.round} 輪 · ` : ''}第 {index + 1} / {level.questions.length} 題
        {question.demo ? '（示範）' : ''}
      </p>
      {question.blocks && (
        <p className="advanced-blocks" aria-label={`拼法 ${question.blocks.join(' ')}`}>
          {question.blocks.map((block, i) => <span key={i} className="advanced-block">{block}</span>)}
        </p>
      )}
      <button type="button" className="big-btn" data-testid="advanced-replay"
        disabled={advancing}
        onClick={() => { if (!advancingRef.current) playQuestion(question, () => setVoiceFailed(true)); }}>
        再聽一次
      </button>
      {voiceFailed && <p role="status">聲音還沒準備好，這題不扣心</p>}
      {feedback && <p role="status">{feedback}</p>}
      <div className="advanced-options">
        {question.options.map((option) => (
          <button key={option.id} type="button" className="big-btn advanced-option"
            data-testid="advanced-option" onClick={() => choose(option.id)}>
            {option.artId && <Art id={option.artId} decorative />}
            <span>{option.label}</span>
            {option.zhuyin && state.hint >= 1 && <span className="advanced-zhuyin">{option.zhuyin}</span>}
          </button>
        ))}
      </div>
    </main>
  );
}

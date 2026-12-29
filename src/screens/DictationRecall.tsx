import { useCallback, useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import type { CharData } from '../data/types';
import { Art } from '../art/Art';
import { celebrate, centerOf } from '../fx/celebrate';
import { say, sayDictationChar, sayDictationPrompt, sayFeedback } from '../speech/say';
import { dictationPromptVariants, examDictationPrompt, pickDictationPromptVariant } from '../dictation/prompt';
import { passThreshold } from '../exam-review/review';
import {
  dictationBand,
  scoreDictation,
  type DictationScore,
  type Pt,
} from '../dictation/similarity';
import './clay-dictation.css';
import { GestureGuide } from '../components/GestureGuide';
import { phoneSideways, SIDEWAYS_QUERY } from '../support/phone-sideways';

const DICTATION_TRACE = [
  { x: 0.3, y: 0.32 }, { x: 0.45, y: 0.26 }, { x: 0.62, y: 0.3 },
  { x: 0.7, y: 0.42 }, { x: 0.58, y: 0.52 }, { x: 0.42, y: 0.6 },
];

// 這兩句有老師錄音（common），畫面的字要跟錄音一樣。
const BLANK_REMINDER = '還沒寫字喔！先寫寫看，記得多少寫多少。';
const WRITE_AGAIN = '沒關係，等一下我們再寫一次。';

const clauses = (text: string) => text.split(/(?<=[，！])/).map((clause) => (
  <span key={clause} className="dictation-clause">{clause}</span>
));

// 白紙默寫（#100）：框內無提示字、無注音、無筆畫數，不念答案。
// 可自由默寫、交卷前可清除重寫。一筆都沒寫就按交卷，不打分數，
// 提醒先寫寫看並再示範一次（看板 #963；總複習 12/25 起也一樣）。
// 交卷後原字慢慢浮現重疊，缺/錯的筆劃閃紅（有限次，減少動態時只靜態標紅）。
export function DictationRecall({
  data,
  guideKey,
  guideSeen,
  onGuideSeen,
  isRepeat,
  canReappear,
  forExam = false,
  voiceScope,
  examRound = 1,
  examCursor = 0,
  zhuyinHint,
  nextLabel = '下一關',
  onResult,
  onNext,
  onBackToMap,
}: {
  data: CharData;
  guideKey: string;
  guideSeen: boolean;
  onGuideSeen: (guideKey: string) => void;
  /** 這次是不是低分重現（或上次中斷續玩） */
  isRepeat: boolean;
  /** 後面還有其他關，<60 分可以隔一關重現 */
  canReappear: boolean;
  /** 總複習：字不是剛剛學的，寫不好的排到下一輪，不是隔一關 */
  forExam?: boolean;
  /** 總複習跨課出題：該字所屬課的語音索引 scope（#1022，不帶字音落裝置 TTS）。 */
  voiceScope?: string;
  /** #999 總複習第幾輪／第幾題（語音台詞與及格線文字用）。 */
  examRound?: number;
  examCursor?: number;
  /** #999 家長開了注音提示才有值：白紙上方顯示該字注音。 */
  zhuyinHint?: string;
  nextLabel?: string;
  onResult: (score: number) => void;
  onNext: () => void;
  onBackToMap: () => void;
}) {
  const boardRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<{ pointerId: number; points: Pt[] } | null>(null);
  const pageHidden = useRef(false);
  const canDraw = () => !pageHidden.current && document.visibilityState !== 'hidden'
    && !phoneSideways() && !document.querySelector('dialog.orientation-notice[open]');
  // Reserve the per-question transition before React commits the next render.
  const phaseRef = useRef<'writing' | 'result' | 'advancing'>('writing');
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const [current, setCurrent] = useState<Pt[]>([]);
  const [result, setResult] = useState<DictationScore | null>(null);
  const [blankReminders, setBlankReminders] = useState(0);
  // 語音提示（#113）：進默寫隨機挑一版自動播（含當下字讀音，畫面不顯示答案）；
  // 重現默寫重新掛載也會再隨機、盡量不與上次同一版。
  const [promptVariant] = useState(() => pickDictationPromptVariant());
  // #999 總複習照輪次／題號播老師錄音，一般默寫照舊隨機挑版。
  const examPrompt = forExam ? examDictationPrompt(examRound, examCursor) : null;
  const playPrompt = () =>
    sayDictationPrompt(examPrompt ? examPrompt.file : dictationPromptVariants[promptVariant].file, data.say, voiceScope);
  // #1028 再聽一次只念該字，不重念前導。
  const playCharOnly = () => sayDictationChar(data.say, voiceScope);
  useEffect(() => {
    playPrompt();
    // 只在進場播一次；重聽走按鈕
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toBoard = (e: React.PointerEvent): Pt => {
    const rect = boardRef.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const discardStroke = useCallback(() => {
    drawingRef.current = null;
    setCurrent([]);
  }, []);

  useEffect(() => {
    // Preserve completed strokes; only the interrupted in-flight stroke is lost.
    const interrupt = () => { if (drawingRef.current) discardStroke(); };
    const onVisibility = () => { if (document.visibilityState === 'hidden') interrupt(); };
    const onPageHide = () => { pageHidden.current = true; interrupt(); };
    const onPageShow = () => { pageHidden.current = false; };
    const sideways = window.matchMedia?.(SIDEWAYS_QUERY);
    const onOrientation = () => { if (sideways?.matches) interrupt(); };
    sideways?.addEventListener?.('change', onOrientation);
    window.addEventListener('blur', interrupt);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      sideways?.removeEventListener?.('change', onOrientation);
      window.removeEventListener('blur', interrupt);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [discardStroke]);

  const startStroke = (e: React.PointerEvent) => {
    if (!canDraw() || phaseRef.current !== 'writing' || !e.isPrimary || e.button !== 0 || drawingRef.current) return;
    e.preventDefault();
    boardRef.current?.setPointerCapture(e.pointerId);
    const p = toBoard(e);
    drawingRef.current = { pointerId: e.pointerId, points: [p] };
    setCurrent([p]);
  };
  const moveStroke = (e: React.PointerEvent) => {
    const drawing = drawingRef.current;
    if (result || !drawing || drawing.pointerId !== e.pointerId) return;
    if (!canDraw()) { discardStroke(); return; }
    const p = toBoard(e);
    const last = drawing.points[drawing.points.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 0.004) return;
    drawing.points = [...drawing.points, p];
    setCurrent(drawing.points);
  };
  const endStroke = (e: React.PointerEvent) => {
    const drawing = drawingRef.current;
    if (!drawing || drawing.pointerId !== e.pointerId) return;
    const done = drawing.points;
    discardStroke();
    if (!canDraw()) return;
    // 幾乎沒動的誤觸不算一筆；只有主指標正常放開才提交。
    if (done.length > 1) setStrokes((s) => [...s, done]);
  };
  const cancelStroke = (e: React.PointerEvent) => {
    if (drawingRef.current?.pointerId !== e.pointerId) return;
    discardStroke();
  };

  const submit = () => {
    if (phaseRef.current !== 'writing') return;
    discardStroke();
    if (strokes.length === 0) {
      setBlankReminders((n) => n + 1);
      say(BLANK_REMINDER, playPrompt);
      return;
    }
    const scored = scoreDictation(data.hanziWriter.medians, strokes);
    phaseRef.current = 'result';
    setResult(scored);
    onResult(scored.score);
    const band = dictationBand(scored.score, forExam ? passThreshold(examRound) : 60);
    if (band === 'great') {
      celebrate('finish', centerOf(boardRef.current));
      sayFeedback('correct');
    } else if (band === 'ok') {
      sayFeedback('correct');
    } else if (canReappear) {
      say(WRITE_AGAIN);
    }
    // <60 不放錯誤音、不扣星，只給鼓勵與重現提示
  };

  const showBlankReminder = blankReminders > 0 && !result && strokes.length === 0;
  const band = result ? dictationBand(result.score, forExam ? passThreshold(examRound) : 60) : null;
  const promptText = result
    ? band === 'great'
      ? '太棒了！你記得這個字！'
      : band === 'ok'
        ? '很接近了，繼續加油！'
        : canReappear
          ? WRITE_AGAIN
          : '沒關係，這個字我們下次再練習。'
    : showBlankReminder
      ? BLANK_REMINDER
    : forExam
      ? '聽聲音，把字寫在白紙上。'
    : isRepeat
      ? '再想一想剛剛學的字，寫在白紙上。'
      : '想一想剛剛學的字，寫在白紙上。';
  const transform = HanziWriter.getScalingTransform(100, 100, 0).transform;
  const weak = new Set(result?.weakStrokes ?? []);

  return (
    <main className="screen flow-screen dictation-screen" data-prompt-variant={promptVariant}>
      <header className="topbar">
        <button
          type="button"
          className="round-btn" data-ui="icon-btn"
          aria-label={forExam ? '回選範圍' : '回地圖'}
          data-testid="btn-dictation-back"
          onClick={onBackToMap}
        >
          <Art id="ui/stage-skins/back" alt="左箭頭" decorative />
        </button>
        <h1 className="map-title">白紙默寫</h1>
        <span className="flow-dots" aria-hidden>
          <span className="dot dot-on" /><span className="dot" /><span className="dot" />
        </span>
      </header>

      {/* 提示框照最長那句（沒寫就交卷的提醒）留高度：提醒出現、消失時，白紙不會上下跳 */}
      <div className="dictation-prompt-slot">
        <p className="dictation-prompt" role="status">{clauses(promptText)}</p>
        <div className="dictation-prompt-room" aria-hidden="true">{clauses(BLANK_REMINDER)}</div>
      </div>

      {forExam && zhuyinHint && (
        <div className="dictation-zhuyin-hint" data-testid="dictation-zhuyin-hint" role="status">
          <span className="dictation-zhuyin-label">注音</span>
          <b>{zhuyinHint}</b>
          <span className="dictation-zhuyin-pass">第 {examRound} 輪 {passThreshold(examRound)} 分以上就過</span>
        </div>
      )}
      <div
        ref={boardRef}
        className="dictation-board"
        data-testid="dictation-board"
        data-phase={result ? 'result' : 'writing'}
        role="img"
        aria-label={result ? '默寫結果，原字浮現重疊' : '白紙默寫區，用手指或滑鼠寫字'}
        onPointerDown={startStroke}
        onPointerMove={moveStroke}
        onPointerUp={endStroke}
        onPointerCancel={cancelStroke}
        onLostPointerCapture={cancelStroke}
      >
        <div className="dictation-cross" aria-hidden>
          <span className="dictation-cross-h" />
          <span className="dictation-cross-v" />
        </div>
        <svg className="dictation-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          {result && (
            <g className="dictation-ref" transform={transform}>
              {data.hanziWriter.strokes.map((d, i) =>
                weak.has(i) ? null : <path key={i} d={d} className="dictation-ref-stroke" />,
              )}
            </g>
          )}
          {result && (
            <g transform={transform}>
              {data.hanziWriter.strokes.map((d, i) =>
                weak.has(i) ? (
                  <path
                    key={i}
                    d={d}
                    className="dictation-weak-stroke"
                    data-testid="dictation-weak-stroke"
                  />
                ) : null,
              )}
            </g>
          )}
          {[...strokes, ...(current.length > 1 ? [current] : [])].map((s, i) => (
            <polyline
              key={i}
              className="dictation-ink"
              points={s.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
            />
          ))}
        </svg>
      </div>

      {!result && (showBlankReminder || !guideSeen) && (
        <GestureGuide
          key={blankReminders}
          guideKey={guideKey}
          kind="trace"
          caption="聽一聽，在白紙上寫寫看"
          captionInside
          toSelector='[data-testid="dictation-board"]'
          tracePoints={DICTATION_TRACE}
          onSeen={onGuideSeen}
        />
      )}
      <div className="dictation-actions">
        {!result ? (
          <>
            <button
              type="button"
              className="big-btn" data-ui="secondary-btn"
              data-testid="btn-dictation-replay"
              aria-label="再聽一次提示"
              onClick={playCharOnly}
            >
              再聽一次
            </button>
            <button
              type="button"
              className="big-btn" data-ui="secondary-btn"
              data-testid="btn-dictation-clear"
              disabled={strokes.length === 0}
              onClick={() => { if (phaseRef.current !== 'writing') return; discardStroke(); setStrokes([]); }}
            >
              清除重寫
            </button>
            <button
              type="button"
              className="big-btn big-btn-primary" data-ui="primary-btn"
              data-testid="btn-dictation-submit"
              onClick={submit}
            >
              交卷
            </button>
          </>
        ) : (
          <>
            <p className="dictation-score" data-testid="dictation-score" role="status">
              相似度 {result.score}%
              {band === 'again' && canReappear && (
                <span className="dictation-again" data-testid="dictation-again">
                  {forExam ? '下一輪再寫一次' : '過一關再寫一次'}
                </span>
              )}
            </p>
            <button
              type="button"
              className="big-btn big-btn-primary" data-ui="primary-btn"
              data-testid="btn-dictation-next"
              onClick={() => {
                if (phaseRef.current !== 'result') return;
                phaseRef.current = 'advancing';
                onNext();
              }}
            >
              {nextLabel}
            </button>
          </>
        )}
      </div>
    </main>
  );
}

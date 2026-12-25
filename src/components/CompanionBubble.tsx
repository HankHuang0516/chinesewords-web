import { useEffect, useMemo, useRef, useState } from 'react';
import { createLineRotation, type CompanionLine, type CompanionLineCategory } from '../companions/lines';
import { sayCompanionLine } from '../speech/say';
import { Art } from '../art/Art';
import { YuanyuanFigure, type YuanyuanAction } from './YuanyuanFigure';
import './companion-bubble.css';

// 全 App 共用一組輪替（同分類不連續重複）；起點用當日日期讓每天開場不同句。
const rotate = createLineRotation(new Date().getDate());

export function nextCompanionLine(category: CompanionLineCategory): CompanionLine {
  return rotate(category);
}

/** 台詞分類 → 圓圓動作（#152：情境切換對應動作）。 */
export function actionForLineCategory(category: CompanionLineCategory): YuanyuanAction {
  switch (category) {
    case 'greeting': case 'ending': return 'wave';
    case 'hint': case 'wrong1': return 'encourage';
    case 'wrong2': return 'hug';
    case 'correct': case 'story': return 'celebrate';
    case 'rest': return 'rest';
    default: return 'idle';
  }
}

/** 圓圓說話泡泡：動畫模型＋台詞，點圓圓或喇叭用固定聲音念、說話中嘴型律動。 */
export function CompanionBubble({
  line,
  testId = 'companion-bubble',
  action,
}: {
  line: CompanionLine;
  testId?: string;
  /** 情境覆寫動作（如已學會的本領、答對/答錯即時反應）；說話中優先 talking。 */
  action?: YuanyuanAction;
}) {
  const [speaking, setSpeaking] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const speak = () => {
    sayCompanionLine(line);
    setSpeaking(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSpeaking(false), 2800);
  };
  return (
    <div className="companion-bubble" data-testid={testId} data-category={line.category}>
      <button
        type="button"
        className="companion-face-btn"
        aria-label={`聽圓圓說：${line.text}`}
        data-testid="companion-figure-btn"
        onClick={speak}
      >
        <YuanyuanFigure size={64}
          action={speaking ? (line.file ? 'talking' : 'celebrate') : action ?? actionForLineCategory(line.category)} />
      </button>
      <p className="companion-text">{line.text}</p>
      <button
        type="button"
        className="companion-say"
        aria-label={`聽圓圓說：${line.text}`}
        data-testid="companion-say"
        onClick={speak}
      >
        <Art id="ui/speaker" decorative />
      </button>
    </div>
  );
}

/** 進畫面時挑一句（同分類輪替），畫面停留期間不換句。 */
export function useCompanionLine(category: CompanionLineCategory): CompanionLine {
  return useMemo(() => rotate(category), [category]);
}

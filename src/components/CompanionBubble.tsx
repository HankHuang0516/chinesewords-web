import { useMemo } from 'react';
import { createLineRotation, type CompanionLine, type CompanionLineCategory } from '../companions/lines';
import { sayCompanionLine } from '../speech/say';
import { Art } from '../art/Art';
import './companion-bubble.css';

// 全 App 共用一組輪替（同分類不連續重複）；起點用當日日期讓每天開場不同句。
const rotate = createLineRotation(new Date().getDate());

export function nextCompanionLine(category: CompanionLineCategory): CompanionLine {
  return rotate(category);
}

/** 圓圓說話泡泡：顯示台詞，點喇叭用固定聲音念。畫面同時只出現這一位角色。 */
export function CompanionBubble({
  line,
  testId = 'companion-bubble',
}: {
  line: CompanionLine;
  testId?: string;
}) {
  return (
    <div className="companion-bubble" data-testid={testId} data-category={line.category}>
      <span className="companion-face" aria-hidden>圓</span>
      <p className="companion-text">{line.text}</p>
      <button
        type="button"
        className="companion-say"
        aria-label={`聽圓圓說：${line.text}`}
        data-testid="companion-say"
        onClick={() => sayCompanionLine(line)}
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

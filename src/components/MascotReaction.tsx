import { CompanionFigure } from './CompanionStage';
import './celebration.css';

// 看板 #152：學習中反應改由小芽動畫模型演出（答對慶祝、答錯鼓勵），
// 不再用靜態 sprout 圖縮放。
export function MascotReaction({ reaction = 'idle' }: { reaction?: 'idle' | 'cheer' | 'comfort' }) {
  const action = reaction === 'cheer' ? 'celebrate' : reaction === 'comfort' ? 'encourage' : 'idle';
  return (
    <span className={`mascot-reaction mascot-${reaction}`} data-testid="mascot-reaction" data-action={action}>
      <CompanionFigure role="xiaoya" action={action} />
    </span>
  );
}

import { artMediaUrl } from '../media/shared-media';
import { Art } from '../art/Art';
import type { LessonIndex } from '../data/types';

export const GRADE_NAMES = ['一', '二', '三', '四', '五', '六'];

export function LockedGrade({ grade, index, onSelect, onBack, onHome }: {
  grade: number;
  index: LessonIndex;
  onSelect: (grade: number) => void;
  onBack: () => void;
  onHome: () => void;
}) {
  const selected = index.grades.find(item => item.grade === grade);
  const open = selected?.open === true;
  return <main className="screen r1-entry r1-locked" data-testid="locked-grade">
    <button type="button" className="round-btn r1-entry-back" aria-label="返回" onClick={onBack}>
      <Art id="ui/stage-skins/back" decorative />
    </button>
    <nav className="r1-grade-options" aria-label="選年級">
      {index.grades.map(({ grade: candidate }) =>
        <button type="button" key={candidate} className="r1-grade-button"
          aria-current={grade === candidate ? 'page' : undefined}
          style={{ backgroundImage: `url(${artMediaUrl(`art/ui/home-skins/grade-${candidate}.webp`)})` }}
          onClick={() => onSelect(candidate)}>{GRADE_NAMES[candidate - 1]}年級</button>
      )}
    </nav>
    <section className="r1-lock-panel" aria-labelledby="r1-grade-title">
      <Art id={open ? 'ui/book' : 'ui/lock'} decorative className="r1-lock-art" />
      <h1 id="r1-grade-title">{GRADE_NAMES[grade - 1]}年級{open ? '' : '即將推出'}</h1>
      <Art id="ui/stage-skins/map-mascot" decorative className="r1-lock-mascot" />
    </section>
    <button type="button" className="round-btn r1-entry-home" aria-label="回首頁" onClick={onHome}>
      <Art id="ui/home" decorative />
    </button>
  </main>;
}

export function ClayLoading({ online, onBack }: { online: boolean; onBack: () => void }) {
  return <main className="screen r1-entry r1-loading" data-testid="clay-loading">
    <button type="button" className="round-btn r1-entry-back" aria-label="返回"
      data-testid="btn-loading-home" onClick={onBack}><Art id="ui/stage-skins/back" decorative /></button>
    <div className="r1-load-center" role="status" aria-live="polite">
      <div className="r1-load-ring" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => {
          const angle = i * Math.PI / 4;
          return <span key={i} style={{ left: `${50 + 48 * Math.sin(angle)}%`, top: `${50 - 48 * Math.cos(angle)}%` }}>
            <Art id="ui/stage-skins/quiz-dot-done" decorative />
          </span>;
        })}
      </div>
      <Art id="ui/sprout" decorative className="r1-load-mascot" />
      <p className="r1-load-message">{online ? '載入中…' : '目前沒有網路'}</p>
    </div>
    <div className="r1-load-progress" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) =>
        <Art key={i} id={i === 0 ? 'ui/stage-skins/quiz-dot-done' : 'ui/stage-skins/quiz-dot-todo'} decorative />
      )}
    </div>
  </main>;
}

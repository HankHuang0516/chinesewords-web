import { ArtHeart } from './ArtMarks';

/** 5 顆心：答錯碎一顆（變灰），心用完也要讓他做完。 */
export function Hearts({ left, total = 5 }: { left: number; total?: number }) {
  return (
    <div
      className="hearts"
      data-testid="hearts"
      data-hearts={left}
      role="img"
      aria-label={`還剩 ${left} 顆心`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`heart${i < left ? '' : ' heart-lost'}`}
          data-testid="heart"
          data-state={i < left ? 'full' : 'lost'}
          aria-hidden
        >
          <ArtHeart lost={i >= left} />
        </span>
      ))}
    </div>
  );
}

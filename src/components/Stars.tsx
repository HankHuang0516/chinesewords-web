import { ArtStar } from './ArtMarks';
import { useEffect } from 'react';

/** 撒星星：≤1.2 秒，點一下跳過。 */
export function StarBurst({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1100);
    return () => clearTimeout(t);
  }, [onDone]);
  const stars = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 90 + (i % 5) * 34;
    return {
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist - 30,
      delay: (i % 6) * 40,
      size: 22 + (i % 4) * 8,
    };
  });
  return (
    <div className="star-burst" data-testid="star-burst" onPointerDown={onDone} aria-hidden>
      {stars.map((s, i) => (
        <span
          key={i}
          className="burst-star"
          style={
            {
              '--dx': `${s.x}px`,
              '--dy': `${s.y}px`,
              animationDelay: `${s.delay}ms`,
              fontSize: s.size,
            } as React.CSSProperties
          }
        >
          <ArtStar />
        </span>
      ))}
    </div>
  );
}

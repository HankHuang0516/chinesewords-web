import { useEffect } from 'react';
import { Art } from '../art/Art';

/** 撒星星：≤1.2 秒，點一下跳過。 */
export function StarBurst({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1100);
    return () => clearTimeout(t);
  }, [onDone]);
  const stars = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    // 看板 #203：小螢幕限縮飛散距離，星星不溢出畫面左右邊。
    const dist = Math.min(90 + (i % 5) * 34, Math.max(60, window.innerWidth / 2 - 44));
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
          <Art id="ui/star" alt="金色星星" decorative />
        </span>
      ))}
    </div>
  );
}

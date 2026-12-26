import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Art } from '../art/Art';
import { isSaying } from '../speech/say';

const RUNS = 2;
/** 跟 gesture-guide.css 的 gesture-carry 一樣長 */
const RUN_MS = 3600;
const CHECK_MS = 200;
/** 老師說完、安靜這麼久才示範 */
const QUIET_MS = 800;

interface Carry { run: number; x: number; y: number; dx: number; dy: number; size: number }

/**
 * 示範拖曳：半透明的手拿著「？」卡，從第一張字卡走到第一個格子，停一下、放開、消失。
 * 老師說話時不示範；播兩次就不再出現，不會停在字卡或格子上。孩子一碰，外層的 GestureGuide 整個收掉。
 */
export function CarryHint({ card, slot, label }: { card: string; slot: string; label: string }) {
  const [carry, setCarry] = useState<Carry | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let quiet = 0;
    let run = 0;
    const wait = () => { timer = setTimeout(check, CHECK_MS); };
    const check = () => {
      quiet = isSaying() ? 0 : quiet + CHECK_MS;
      const from = document.querySelector(card)?.getBoundingClientRect();
      const to = document.querySelector(slot)?.getBoundingClientRect();
      const seen = from && to && [from, to].every((r) => r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight);
      if (quiet < QUIET_MS || !seen) { wait(); return; }
      const [x, y] = [from.left + from.width / 2, from.top + from.height / 2];
      run += 1;
      setCarry({ run, x, y, dx: to.left + to.width / 2 - x, dy: to.top + to.height / 2 - y, size: Math.min(from.width, from.height) });
      timer = setTimeout(() => {
        setCarry(null);
        quiet = 0;
        if (run < RUNS) wait();
      }, RUN_MS);
    };
    // 字卡和格子移動了（轉向、捲動）就先收起來，不指到錯的地方
    const hide = () => setCarry(null);
    wait();
    window.addEventListener('resize', hide);
    window.addEventListener('scroll', hide, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', hide);
      window.removeEventListener('scroll', hide, true);
    };
  }, [card, slot]);

  if (!carry) return null;
  return (
    <div
      key={carry.run}
      className="gesture-hand gesture-hand-carry"
      data-testid="carry-hint"
      style={{ left: carry.x, top: carry.y, '--dx': `${carry.dx}px`, '--dy': `${carry.dy}px`, '--carry-card': `${carry.size}px` } as CSSProperties}
    >
      <span className="gesture-ghost-card">
        <Art id="ui/stage-skins/word-tile" decorative className="gesture-ghost-art" />
        <span className="gesture-ghost-label">{label}</span>
      </span>
      <Art id="ui/finger-up" decorative className="gesture-finger" />
    </div>
  );
}

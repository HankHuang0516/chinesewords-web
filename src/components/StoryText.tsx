import { useLayoutEffect, useRef, useState } from 'react';
import type { RubyChar } from '../data/types';
import { useSettings } from '../settings/settings';
import { rowsOf, splitRows, type TextPart } from '../story/pages';
import { RubyLine } from './Ruby';

/** 上下各多露 2px，注音的輕聲點、聲調不會被切到。 */
const EDGE = 2;

/** 故事書的文字：書頁放不下就分成幾段，一次只露出完整的幾列（part 從 0 起）。 */
export function StoryText({ ruby, words, part, onParts }: {
  ruby: RubyChar[];
  words: ReadonlySet<string>;
  part: number;
  /** 量好這一頁分成幾段 */
  onParts: (count: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const [parts, setParts] = useState<TextPart[]>([]);
  const { zhuyin } = useSettings();
  const report = useRef(onParts);
  report.current = onParts;

  useLayoutEffect(() => {
    const measure = () => {
      if (!box.current || !flow.current) return;
      const style = getComputedStyle(box.current);
      const room = box.current.clientHeight - parseFloat(style.paddingTop || '0') - parseFloat(style.paddingBottom || '0') - EDGE * 2;
      const origin = flow.current.getBoundingClientRect().top;
      const rows = rowsOf([...flow.current.querySelectorAll('.ruby')].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top - origin, bottom: r.bottom - origin };
      }));
      // 沒有高度限制的版面（手機短句，書跟著文字長高）只有一段
      const next = splitRows(rows, box.current.dataset.fixed === 'true' && room > 0 ? room : Infinity);
      setParts((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      report.current(next.length);
    };
    // 書的高度是不是固定的，由 CSS 決定（--story-fixed）
    const mark = () => {
      if (box.current) box.current.dataset.fixed = String(getComputedStyle(box.current).getPropertyValue('--story-fixed').trim() === '1');
      measure();
    };
    mark();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(mark);
    if (box.current) observer?.observe(box.current);
    if (flow.current) observer?.observe(flow.current);
    void document.fonts?.ready.then(mark);
    return () => observer?.disconnect();
  }, [ruby, zhuyin]);

  const shown = parts[Math.min(part, parts.length - 1)];
  // 看板 #1003：最後一段太短時窗高跟著縮，書本空一大塊。窗高固定用最長一段，
  // 短段文字在窗內置中，翻段時書頁不跳動。
  const windowHeight = parts.length > 1 ? Math.max(...parts.map((p) => p.height)) : 0;
  const centerOffset = shown && parts.length > 1 ? (windowHeight - shown.height) / 2 : 0;
  return (
    <div className="story-words" ref={box} data-parts={parts.length || undefined}>
      <div className="story-window" style={shown && parts.length > 1 ? { height: windowHeight + EDGE * 2 } : undefined}>
        <div className="story-flow" ref={flow} style={shown && parts.length > 1 ? {
          transform: `translateY(${EDGE + centerOffset - shown.top}px)`,
          // 置中後上一段的列會露進窗頂，裁掉 shown.top 之前的列
          clipPath: centerOffset > 0 ? `inset(${Math.max(0, shown.top - EDGE)}px 0 0 0)` : undefined,
        } : undefined}>
          <RubyLine ruby={ruby} size={48} keepPunctuation words={words} />
        </div>
      </div>
    </div>
  );
}

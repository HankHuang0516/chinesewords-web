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
  onParts: (count: number, starts: number[]) => void;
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
        return { top: r.top - origin, bottom: r.bottom - origin, chars: 1 };
      }));
      // 沒有高度限制的版面（手機短句，書跟著文字長高）只有一段
      const next = splitRows(rows, box.current.dataset.fixed === 'true' && room > 0 ? room : Infinity);
      setParts((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      const total = next.reduce((n, p) => n + (p.chars ?? 0), 0) || 1;
      let seen = 0;
      report.current(next.length, next.map((p) => { const at = seen / total; seen += p.chars ?? 0; return at; }));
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
  return (
    <div className="story-words" ref={box} data-parts={parts.length || undefined}>
      <div className="story-window" style={shown && parts.length > 1 ? { height: shown.height + EDGE * 2 } : undefined}>
        <div className="story-flow" ref={flow} style={shown && parts.length > 1 ? { transform: `translateY(${EDGE - shown.top}px)` } : undefined}>
          <RubyLine ruby={ruby} size={48} keepPunctuation words={words} />
        </div>
      </div>
    </div>
  );
}

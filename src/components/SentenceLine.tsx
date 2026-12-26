import { useLayoutEffect, useRef, useState } from 'react';
import type { RubyChar } from '../data/types';
import { balanceRows } from '../story/balance';
import { wordLengths } from '../story/segment.mjs';
import { Ruby, rubyGroups } from './Ruby';

/** 差幾 px 就要拆詞時，一行可以多伸出去的寬度（左右各一半，框的留白 28px 裡） */
const SPARE = 6;

/** 拼句的整句：標點跟著前一個字，每行差不多長，詞不拆開。 */
export function SentenceLine({ ruby, words, size, highlight, hideZhuyinLabel = false }: {
  ruby: RubyChar[];
  words: ReadonlySet<string>;
  size: number;
  highlight: string;
  hideZhuyinLabel?: boolean;
}) {
  const line = useRef<HTMLSpanElement>(null);
  const [rows, setRows] = useState<{ count: number; hang: number; tight: boolean }[]>([]);
  const groups = rubyGroups(ruby, true);

  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    const wordOf = wordLengths(ruby.map((it) => it.c), words).flatMap((n, word) => Array<number>(n).fill(word));
    let at = 0;
    const wordAt = rubyGroups(ruby, true).map((group) => {
      const word = wordOf[at + Math.max(0, group.findIndex((it) => it.z !== null))];
      at += group.length;
      return word;
    });
    const measure = () => {
      const style = getComputedStyle(el);
      const room = el.getBoundingClientRect().width - parseFloat(style.paddingLeft || '0') - parseFloat(style.paddingRight || '0');
      const parts = [...el.querySelectorAll<HTMLElement>('[data-part]')];
      // 行尾的「，。」小小的在格子中間，右邊的空白伸到框的留白裡，一行多放得下一個字
      const hang = parts.map((part) => {
        const last = part.lastElementChild;
        if (!last || !/^[，。、；：]$/.test(last.getAttribute('aria-label') ?? '')) return 0;
        return Math.max(0, last.getBoundingClientRect().width - parseFloat(getComputedStyle(last).fontSize) * 0.4);
      });
      const widths = parts.map((part) => part.getBoundingClientRect().width);
      const gap = parseFloat(style.columnGap) || 0;
      const counts = room > 0 ? balanceRows(widths, gap, room, wordAt.map((word, i) => word === wordAt[i + 1]), hang, 5, SPARE) : [];
      let end = 0;
      const next = counts.map((count) => {
        const width = widths.slice(end, (end += count)).reduce((sum, w) => sum + w, gap * (count - 1)) - hang[end - 1];
        return { count, hang: hang[end - 1], tight: count > 1 && width > room + 0.5 };
      });
      setRows((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    measure();
    void document.fonts?.ready.then(measure);
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [ruby, words]);

  const drawn = groups.map((group, i) => (
    <span key={i} className="ruby-group" data-part>
      {group.map((item, k) => (
        <Ruby key={k} item={item} size={size} color={item.c === highlight ? '#b62331' : undefined} hideZhuyinLabel={hideZhuyinLabel} />
      ))}
    </span>
  ));
  if (rows.length === 0 || rows.reduce((sum, row) => sum + row.count, 0) !== drawn.length) return <span ref={line} className="ruby-line">{drawn}</span>;
  let from = 0;
  return (
    <span ref={line} className="ruby-line">
      {rows.map(({ count, hang, tight }, i) => <span key={`row-${i}`} className="ruby-row" style={{ ...(hang ? { flexBasis: `calc(100% + ${hang}px)`, marginInlineEnd: -hang } : {}), ...(tight ? { columnGap: 0 } : {}) }}>{drawn.slice(from, (from += count))}</span>)}
    </span>
  );
}

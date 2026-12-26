import { useLayoutEffect, useRef, useState } from 'react';
import type { RubyChar } from '../data/types';
import { balanceRows } from '../story/balance';
import { wordLengths } from '../story/segment.mjs';
import { Ruby, rubyGroups } from './Ruby';

/** 拼句的整句：標點跟著前一個字，每行差不多長，詞不拆開。 */
export function SentenceLine({ ruby, words, size, highlight, hideZhuyinLabel = false }: {
  ruby: RubyChar[];
  words: ReadonlySet<string>;
  size: number;
  highlight: string;
  hideZhuyinLabel?: boolean;
}) {
  const line = useRef<HTMLSpanElement>(null);
  const [rows, setRows] = useState<number[]>([]);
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
      const parts = [...el.querySelectorAll<HTMLElement>('[data-part]')].map((part) => part.getBoundingClientRect().width);
      const next = room > 0 ? balanceRows(parts, parseFloat(style.columnGap) || 0, room, wordAt.map((word, i) => word === wordAt[i + 1])) : [];
      setRows((prev) => (prev.join() === next.join() ? prev : next));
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
  if (rows.length === 0 || rows.reduce((a, b) => a + b, 0) !== drawn.length) return <span ref={line} className="ruby-line">{drawn}</span>;
  let from = 0;
  return (
    <span ref={line} className="ruby-line">
      {rows.map((count, i) => <span key={`row-${i}`} className="ruby-row">{drawn.slice(from, (from += count))}</span>)}
    </span>
  );
}

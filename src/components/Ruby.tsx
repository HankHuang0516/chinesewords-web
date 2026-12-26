import type { RubyChar } from '../data/types';
import { useSettings } from '../settings/settings';
import { wordLengths } from '../story/segment.mjs';

const TONES = ['ˊ', 'ˇ', 'ˋ', '˙'];

export function splitZhuyin(z: string): { letters: string[]; tone: string | null; light: boolean } {
  let tone: string | null = null;
  let light = false;
  const letters: string[] = [];
  for (const ch of z) {
    if (TONES.includes(ch)) {
      tone = ch;
      if (ch === '˙') light = true;
    } else {
      letters.push(ch);
    }
  }
  return { letters, tone, light };
}

/** 一個字 + 右邊直排注音（聲調在右邊，輕聲點在上面），跟課本一樣。 */
export function Ruby({
  item,
  size = 56,
  color,
  showZhuyin = true,
  hideZhuyinLabel = false,
}: {
  item: RubyChar;
  size?: number;
  color?: string;
  showZhuyin?: boolean;
  /** 看板 #906：注音默認隱藏時，讀屏標籤也不洩注音；預設不影響其他頁。 */
  hideZhuyinLabel?: boolean;
}) {
  const settings = useSettings();
  const z = showZhuyin && settings.zhuyin ? item.z : null;
  const parts = z ? splitZhuyin(z) : null;
  return (
    <span
      className="ruby"
      style={{ fontSize: size, color }}
      aria-label={z && !hideZhuyinLabel ? `${item.c} ${z}` : item.c}
    >
      <span className="ruby-char" data-ui="char">{item.c}</span>
      {parts && (
        <span className="ruby-zhuyin" style={{ fontSize: Math.max(11, size * 0.26) }} aria-hidden>
          {parts.light && <span className="ruby-light">˙</span>}
          {parts.letters.map((l, i) => (
            <span key={i} className="ruby-letter">
              {l}
            </span>
          ))}
          {parts.tone && !parts.light && <span className="ruby-tone">{parts.tone}</span>}
        </span>
      )}
    </span>
  );
}

/** 標點跟著前一個字、開引號跟著後一個字，換行時不會落單。 */
export function rubyGroups(ruby: RubyChar[], keepPunctuation: boolean): RubyChar[][] {
  const groups: RubyChar[][] = [];
  const trailing = /^[，。！？、；：）」』》…—]+$/;
  const opening = /^[（「『《]+$/;
  for (const item of ruby) {
    const last = groups[groups.length - 1];
    if (keepPunctuation && last && (trailing.test(item.c) || last.every(it => opening.test(it.c)))) last.push(item);
    else groups.push([item]);
  }
  return groups;
}

export function RubyLine({
  ruby,
  size = 56,
  highlight,
  showZhuyin = true,
  keepPunctuation = false,
  hideZhuyinLabel = false,
  words,
}: {
  ruby: RubyChar[];
  size?: number;
  highlight?: string;
  showZhuyin?: boolean;
  keepPunctuation?: boolean;
  /** 看板 #980：作答關卡注音默認隱藏時，讀屏標籤也不洩注音；預設不影響教學/閱讀頁。 */
  hideZhuyinLabel?: boolean;
  /** 給詞表就以詞換行：「什麼」「右手」不拆成兩行（整個詞放不下一行時才在詞裡換）。 */
  words?: ReadonlySet<string>;
}) {
  const groups = rubyGroups(ruby, keepPunctuation);
  const draw = (item: RubyChar, key: number) => (
    <Ruby key={key} item={item} size={size} color={highlight && item.c === highlight ? '#b62331' : undefined}
      showZhuyin={showZhuyin} hideZhuyinLabel={hideZhuyinLabel} />
  );
  const drawGroup = (group: RubyChar[], i: number) => group.length === 1 ? draw(group[0], i) : (
    <span key={i} className="ruby-group">{group.map(draw)}</span>
  );
  if (!words) return <span className="ruby-line">{groups.map(drawGroup)}</span>;
  // 每個字屬於第幾個詞；標點跟著它貼著的字走，所以看每組裡的第一個國字。
  const wordOf = wordLengths(ruby.map((it) => it.c), words).flatMap((n, word) => Array<number>(n).fill(word));
  const lines: { word: number; groups: RubyChar[][] }[] = [];
  let at = 0;
  for (const group of groups) {
    const han = group.findIndex((it) => it.z !== null);
    const word = wordOf[at + Math.max(0, han)];
    at += group.length;
    const last = lines[lines.length - 1];
    if (last && last.word === word) last.groups.push(group);
    else lines.push({ word, groups: [group] });
  }
  return (
    <span className="ruby-line">
      {lines.map((line, i) => line.groups.length === 1 ? drawGroup(line.groups[0], i) : (
        <span key={i} className="ruby-word">{line.groups.map(drawGroup)}</span>
      ))}
    </span>
  );
}

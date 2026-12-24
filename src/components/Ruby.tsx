import type { RubyChar } from '../data/types';
import { useSettings } from '../settings/settings';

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

export function RubyLine({
  ruby,
  size = 56,
  highlight,
  showZhuyin = true,
  keepPunctuation = false,
  hideZhuyinLabel = false,
}: {
  ruby: RubyChar[];
  size?: number;
  highlight?: string;
  showZhuyin?: boolean;
  keepPunctuation?: boolean;
  /** 看板 #980：作答關卡注音默認隱藏時，讀屏標籤也不洩注音；預設不影響教學/閱讀頁。 */
  hideZhuyinLabel?: boolean;
}) {
  const groups: RubyChar[][] = [];
  const trailing = /^[，。！？、；：）」』》…]+$/;
  const opening = /^[（「『《]+$/;
  for (const item of ruby) {
    const last = groups[groups.length - 1];
    if (keepPunctuation && last && (trailing.test(item.c) || last.every(it => opening.test(it.c)))) last.push(item);
    else groups.push([item]);
  }
  const draw = (item: RubyChar, key: number) => (
    <Ruby key={key} item={item} size={size} color={highlight && item.c === highlight ? '#b62331' : undefined}
      showZhuyin={showZhuyin} hideZhuyinLabel={hideZhuyinLabel} />
  );
  return (
    <span className="ruby-line">
      {groups.map((group, i) => group.length === 1 ? draw(group[0], i) : (
        <span key={i} className="ruby-group">{group.map(draw)}</span>
      ))}
    </span>
  );
}

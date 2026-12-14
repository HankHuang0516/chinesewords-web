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
}: {
  item: RubyChar;
  size?: number;
  color?: string;
  showZhuyin?: boolean;
}) {
  const settings = useSettings();
  const z = showZhuyin && settings.zhuyin ? item.z : null;
  const parts = z ? splitZhuyin(z) : null;
  return (
    <span
      className="ruby"
      style={{ fontSize: size, color }}
      aria-label={z ? `${item.c} ${z}` : item.c}
    >
      <span className="ruby-char">{item.c}</span>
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
}: {
  ruby: RubyChar[];
  size?: number;
  highlight?: string;
  showZhuyin?: boolean;
}) {
  return (
    <span className="ruby-line">
      {ruby.map((r, i) => (
        <Ruby
          key={i}
          item={r}
          size={size}
          color={highlight && r.c === highlight ? '#e63946' : undefined}
          showZhuyin={showZhuyin}
        />
      ))}
    </span>
  );
}

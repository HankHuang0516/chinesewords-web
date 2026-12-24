import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Char = { char: string; zhuyin: string; mainWord?: [string, string?] | null; moreWords?: [string, string?][]; textbookWords?: string[]; words: { w: string; ruby: { c: string; z: string | null }[] }[] };
const lessons = readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f))
  .map((f) => ({ f, chars: JSON.parse(readFileSync(`public/content/${f}`, 'utf8')).chars as Char[] }));
const wordsOf = (c: Char) => [c.mainWord?.[0], ...(c.moreWords ?? []).map((m) => m[0]), ...(c.textbookWords ?? []), ...c.words.map((w) => w.w)].filter(Boolean) as string[];

describe('例詞適合小學生、讀音跟生字卡一樣（12/24）', () => {
  it('毒品、菸這類的詞不出現在任何例詞和搜尋', () => {
    const unfit = /嗎啡|鴉片|海洛因|大麻|吸毒|販毒|毒品|吸菸|抽菸|香菸|菸蒂|賭|嫖|妓|色情|自殺|上吊|再嫁|捉拿|可憐蟲/;
    const hits = lessons.flatMap(({ f, chars }) => chars.flatMap((c) => wordsOf(c).filter((w) => unfit.test(w)).map((w) => `${f} ${c.char} ${w}`)));
    expect(hits).toEqual([]);
    expect(readFileSync('public/content/search-words.json', 'utf8')).not.toMatch(unfit);
  });

  it('嗎、給、著三個版本讀音一樣，跟同一課的例詞對得起來', () => {
    const want: Record<string, string> = { 嗎: '˙ㄇㄚ', 給: 'ㄍㄟˇ', 著: '˙ㄓㄜ' };
    const cards = lessons.flatMap(({ f, chars }) => chars.filter((c) => want[c.char]).map((c) => ({ f, c })));
    expect(cards.length).toBeGreaterThanOrEqual(9);
    for (const { f, c } of cards) {
      expect(c.zhuyin, `${f} ${c.char}`).toBe(want[c.char]);
      for (const w of c.words) expect(w.ruby.find((r) => r.c === c.char)?.z, `${f} ${w.w}`).toBe(want[c.char]);
    }
  });
});

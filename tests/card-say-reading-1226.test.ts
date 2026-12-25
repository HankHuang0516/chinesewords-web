import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';
import type { Lesson } from '../src/data/types';

// 看板 #1060：畫面寫「長 ㄓㄤˇ」，字卡卻念「長，好長的長」（ㄔㄤˊ）。
// 生字標音、字卡念的那個詞裡這個字的音、錄音清單標的音，三個要一樣；課文念哪個音就用哪個音。
type Card = Pick<Lesson['chars'][number], 'char' | 'zhuyin' | 'say' | 'words'>;
const lessons = readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson);
const card = (id: string, char: string) => lessons.find((l) => l.id === id)!.chars.find((c) => c.char === char)!;
const { entries } = loadVoiceManifest('.') as { entries: { text: string; zhuyin: string }[] };
const recorded = new Map(entries.map((e) => [e.text, e.zhuyin]));

/** 清單的標音一個字一個字排好；「˙」寫在前面或後面算一樣。 */
const syllables = (zhuyin: string) => zhuyin.split(/\s+/).map((z) => z.replace(/[^ㄅ-ㄩˊˇˋ˙]/g, '')).filter(Boolean)
  .map((z) => (z.includes('˙') ? `˙${z.replace('˙', '')}` : z));
/** 輕聲（慢慢、漂亮）和「一、不」變調，清單照實際念的標，不算不同音。 */
const sameSound = (char: string, a: string, b: string) => a === b || a.includes('˙') || b.includes('˙') || '一不'.includes(char);

/** 字卡念的「長，好長的長」跟生字標音不同，就說出哪裡不同。 */
function mismatches({ char, zhuyin, say, words }: Card, sound = recorded.get(say)): string[] {
  const out: string[] = [];
  const lead = say.startsWith(`${char}，`) ? 1 : 0;
  const word = say.match(/^(?:.，)?(.+)的.$/u)?.[1] ?? say;
  const ruby = words.find((w) => w.w === word)?.ruby;
  const inWord = ruby?.filter((r) => r.c === char).map((r) => r.z);
  if (inWord && !inWord.includes(zhuyin)) out.push(`${char} 標 ${zhuyin}，例詞「${word}」念 ${inWord.join('、')}`);
  if (!sound) return out;
  const read = syllables(sound);
  if ((lead && read[0] !== zhuyin) || (say.length > 1 && say.endsWith(char) && read[read.length - 1] !== zhuyin)) out.push(`${char} 標 ${zhuyin}，錄音「${say}」標 ${sound}`);
  if (ruby && say.length > 1 && ruby.some((r, i) => r.c === char && !sameSound(char, r.z ?? '', read[lead + i] ?? ''))) {
    out.push(`「${word}」畫面標 ${ruby.map((r) => r.z).join(' ')}，錄音「${say}」標 ${sound}`);
  }
  return out;
}

describe('生字標音＝字卡例詞裡那個字的音（12/26）', () => {
  it('全部課文每一張字卡：標音、例詞、錄音清單三個一樣', () => {
    const cards = lessons.flatMap((l) => l.chars.map((c) => ({ id: l.id, c })));
    expect(cards.length).toBeGreaterThan(4900);
    expect(cards.flatMap(({ id, c }) => mismatches(c).map((m) => `${id} ${m}`))).toEqual([]);
  });

  it('這個檢查抓得到改之前的「長」和「懵」', () => {
    const long = card('k1-06', '長');
    expect(mismatches({ ...long, zhuyin: 'ㄓㄤˇ' })).toHaveLength(2);
    expect(mismatches(card('hanlin-g6-b-l08', '懵'), 'ㄇㄥˇ， ㄇㄥˊ ㄉㄨㄥˇ ˙ㄉㄜ ㄇㄥˇ')).toHaveLength(1);
    expect(mismatches({ ...long, words: [] }, 'ㄔㄤˊ， ㄏㄠˇ ㄓㄤˇ ˙ㄉㄜ ㄔㄤˊ')).toEqual([]);
    expect(mismatches(long, 'ㄔㄤˊ， ㄏㄠˇ ㄓㄤˇ ˙ㄉㄜ ㄔㄤˊ')).toHaveLength(1);
  });

  it.each([
    ['k1-06', '長', 'ㄔㄤˊ', '長，好長的長'], ['hanlin-g2-a-l11', '仔', 'ㄗˇ', '仔，仔細的仔'], ['hanlin-g1-b-l07', '背', 'ㄅㄟ', '背，背書包的背'],
    ['hanlin-g1-b-l09', '覺', 'ㄐㄩㄝˊ', '覺，覺得的覺'], ['hanlin-g2-a-l04', '蝦', 'ㄏㄚˊ', '蝦，蝦蟆的蝦'], ['nani-g2-b-l10', '切', 'ㄑㄧㄝˋ', '切，一切的切'],
    ['nani-g2-b-l12', '鋪', 'ㄆㄨˋ', '鋪，床鋪的鋪'], ['nani-g1-b-l09', '當', 'ㄉㄤˋ', '當，當成的當'],
    ['hanlin-g1-b-l09', '得', '˙ㄉㄜ', '覺得的得'],
    ['hanlin-g3-b-l02', '差', 'ㄔㄚ', '差，差別的差'], ['hanlin-g4-b-l06', '鋪', 'ㄆㄨ', '鋪，鋪床的鋪'], ['nani-g4-a-l02', '骨', 'ㄍㄨˇ', '骨，排骨的骨'],
  ])('%s「%s」照課文念 %s，字卡念「%s」', (id, char, zhuyin, say) => {
    const c = card(id, char);
    expect([c.zhuyin, c.say]).toEqual([zhuyin, say]);
    const page = lessons.find((l) => l.id === id)!.story.pages.flatMap((p) => p.ruby.filter((r) => r.c === char).map((r) => r.z));
    for (const z of page) expect(z).toBe(zhuyin);
  });

  it('唾沫、邋裡邋遢、裹腳照《簡編本》單字的音，不標輕聲', () => {
    const word = (id: string, char: string, w: string) => card(id, char).words.find((x) => x.w === w)!.ruby.map((r) => r.z).join(' ');
    expect(word('hanlin-g4-a-l01', '沫', '唾沫')).toBe('ㄊㄨㄛˋ ㄇㄛˋ');
    expect(word('nani-g6-b-l08', '邋', '邋裡邋遢')).toBe('ㄌㄚ ㄌㄧˇ ㄌㄚ ㄊㄚˋ');
    expect(word('hanlin-g6-a-l11', '裹', '裹腳')).toBe('ㄍㄨㄛˇ ㄐㄧㄠˇ');
  });
});

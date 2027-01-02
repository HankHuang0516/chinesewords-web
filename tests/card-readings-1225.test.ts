import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lessonArtId } from '../src/art/Art';
import { otherReadingIn } from '../src/data/reading';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';
import type { Lesson } from '../src/data/types';

const lessons = readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson);
const card = (id: string, char: string) => lessons.find((l) => l.id === id)!.chars.find((c) => c.char === char)!;

describe('字卡的音和例詞的音（12/25）', () => {
  it.each([
    ['k1-02', '啊', '˙ㄚ'], ['hanlin-g1-b-l01', '呀', '˙ㄧㄚ'],
    ['hanlin-g1-b-l01', '還', 'ㄏㄞˊ'], ['hanlin-g1-b-l02', '樂', 'ㄌㄜˋ'], ['hanlin-g1-b-l08', '啊', '˙ㄚ'], ['hanlin-g2-a-l12', '曲', 'ㄑㄩ'],
    ['nani-g2-a-l08', '嚇', 'ㄒㄧㄚˋ'], ['nani-g2-b-l05', '晃', 'ㄏㄨㄤˋ'], ['nani-g2-b-l08', '興', 'ㄒㄧㄥˋ'], ['hanlin-g4-b-l09', '劃', 'ㄏㄨㄚˊ'],
    ['hanlin-g6-b-l01', '剌', 'ㄌㄚˋ'],
    // 12/26 主音照課本詞：我和你、水草下的呱呱（青蛙叫聲）、種田
    ['hanlin-g1-a-l01', '和', 'ㄏㄢˋ'], ['hanlin-g2-a-l04', '呱', 'ㄍㄨㄚ'], ['nani-g1-b-l12', '種', 'ㄓㄨㄥˋ'],
  ])('%s「%s」念 %s，原本的音在「另一個讀音」', (id, char, zhuyin) => {
    const c = card(id, char);
    expect(c.zhuyin).toBe(zhuyin);
    expect(c.otherReadings.length).toBeGreaterThan(0);
    for (const [z, words] of c.otherReadings) {
      expect(z).not.toBe(zhuyin);
      expect(words.length).toBeGreaterThan(0);
      for (const w of words) expect(w).toContain(char);
    }
    for (const s of c.sentences) expect(otherReadingIn(s.ruby, char, zhuyin), s.text).toBeNull();
  });

  it('「個」照《簡編本》本音 ㄍㄜˋ，字卡念「個子的個」；一個、這個裡念輕聲，靠拼詞關提示', () => {
    const cards = lessons.flatMap((l) => l.chars.filter((c) => c.char === '個').map((c) => ({ id: l.id, c })));
    expect(cards.map(({ id }) => id).sort()).toEqual(['hanlin-g1-a-l03', 'k1-02', 'nani-g1-a-l05']);
    for (const { id, c } of cards) {
      expect([c.zhuyin, c.say], id).toEqual(['ㄍㄜˋ', '個子的個']);
      for (const w of c.words.filter((x) => ['一個', '這個', '哪個'].includes(x.w))) expect(otherReadingIn(w.ruby, '個', c.zhuyin), w.w).toBe('˙ㄍㄜ');
    }
  });

  it('「劃」的例句、測驗、題庫、聽寫都是「流星劃破夜空」，念 ㄏㄨㄚˊ', () => {
    const lesson = lessons.find((l) => l.id === 'hanlin-g4-b-l09')!;
    expect(card('hanlin-g4-b-l09', '劃').sentences.map((x) => [x.text, x.ruby.find((r) => r.c === '劃')!.z])).toEqual([['流星劃破夜空。', 'ㄏㄨㄚˊ']]);
    const quiz = lesson.quizzes.flatMap((q) => q.items).filter((i) => i.answer === '劃');
    expect(quiz.map((i) => [i.sentence, i.ruby.find((r) => r.c === '劃')!.z])).toEqual([['流星劃破夜空', 'ㄏㄨㄚˊ']]);
    const raw = readFileSync('public/content/hanlin-g4-b-l09.json', 'utf8');
    expect(raw).not.toContain('劃過夜空');
    expect(raw).not.toContain('劃了一條直線');
    expect(readFileSync(`public/art/${lessonArtId('hanlin-g4-b-l09', card('hanlin-g4-b-l09', '劃').sentences[0].art)}.webp`).length).toBeGreaterThan(1000);
  });

  it('「嚇，嚇一跳的嚇」三課都用念 ㄒㄧㄚˋ 的那支，標 ㄏㄜˋ 的舊錄音不在了', () => {
    const { entries } = loadVoiceManifest('.') as { entries: { text: string; zhuyin: string }[] };
    expect(entries.filter((e) => e.text === '嚇，嚇一跳的嚇').map((e) => e.zhuyin.split('，')[0])).toEqual(['ㄒㄧㄚˋ']);
    for (const id of ['nani-g2-a-l08', 'hanlin-g3-b-l01', 'hanlin-g2-b-l12']) {
      const index = JSON.parse(readFileSync(`public/voice/${id}/index.json`, 'utf8')) as { files: Record<string, string> };
      expect(index.files['嚇，嚇一跳的嚇'], id).toBe('hanlin-g2-b-l12/hanlin-g2-b-l12-char-11.mp3');
    }
  });

  it('全部課文：除了「個」，沒有一張字卡的例詞「每一個」都跟字卡的音不同', () => {
    const wrong = lessons.flatMap((l) => l.chars.filter((c) => c.char !== '個' && c.words.every((w) => otherReadingIn(w.ruby, c.char, c.zhuyin)))
      .map((c) => `${l.id} ${c.char} ${c.zhuyin}`));
    expect(wrong).toEqual([]);
  });

  it('只有一個例詞不同的字卡，拼好後畫面會寫出那個音', () => {
    expect(otherReadingIn([{ c: '背', z: 'ㄅㄟ' }, { c: '書', z: 'ㄕㄨ' }, { c: '包', z: 'ㄅㄠ' }], '背', 'ㄅㄟˋ')).toBe('ㄅㄟ');
    expect(otherReadingIn([{ c: '長', z: 'ㄔㄤˊ' }, { c: '長', z: 'ㄓㄤˇ' }], '長', 'ㄓㄤˇ')).toBeNull();
    const mixed = lessons.flatMap((l) => l.chars.filter((c) => c.words.some((w) => otherReadingIn(w.ruby, c.char, c.zhuyin))));
    expect(mixed.length).toBeGreaterThan(50);
    const flow = readFileSync('src/screens/CharFlow.tsx', 'utf8');
    expect(flow).toContain('data-testid="word-reading"');
    expect(flow).toContain('if (wordReading) setZhuyinRevealed(true)');
  });

  it('清單和課文一致；重新產生教材後忘了套用會被擋', () => {
    expect(execFileSync('python3', ['tools/fix_cards.py', '.', '--check'], { encoding: 'utf8' })).toContain('PASS');
    expect(readFileSync('tools/fix_ruby.py', 'utf8')).toContain('fix_cards.run(');
  });
});

describe('不適合的拼詞換掉（12/25）', () => {
  it('凶手、殺手、炸藥、死了、胸部、葡萄酒不當拼詞，錄音和搜尋也沒有', () => {
    const gone = ['凶手', '殺手', '炸藥', '死了', '胸部', '葡萄酒'];
    const used = lessons.flatMap((l) => l.chars.flatMap((c) => [c.mainWord, ...(c.moreWords as [string][] ?? [])].filter(Boolean).map((m) => (m as [string])[0])
      .concat(c.textbookWords ?? [], c.words.map((w) => w.w)).filter((w) => gone.includes(w)).map((w) => `${l.id} ${c.char} ${w}`)));
    expect(used).toEqual([]);
    const { entries } = loadVoiceManifest('.') as { entries: { text: string; uses?: { lesson: string }[] }[] };
    expect(entries.filter((e) => gone.includes(e.text))).toEqual([]);
    expect(card('nani-g3-b-l11', '枯').words.map((w) => w.w)).toEqual(['枯木', '枯萎']);
  });

  it('換上的詞都有圖；咖啡廳、殺蟲劑、胸口用現成錄音', () => {
    const pictures = JSON.parse(readFileSync('src/art/word-pictures.json', 'utf8')) as Record<string, string>;
    for (const w of ['凶巴巴', '殺蟲劑', '炸開', '死結', '胸口', '葡萄', '枯萎', '咖啡廳']) expect(readFileSync(`public/art/${pictures[w]}.webp`).length, w).toBeGreaterThan(1000);
    for (const [lesson, word] of [['hanlin-g6-b-l01', '咖啡廳'], ['hanlin-g5-b-l11', '殺蟲劑'], ['hanlin-g3-b-l08', '胸口'], ['nani-g6-b-l06', '葡萄']]) {
      const index = JSON.parse(readFileSync(`public/voice/${lesson}/index.json`, 'utf8')) as { files: Record<string, string> };
      expect(readFileSync(`public/voice/${index.files[word]}`).length, word).toBeGreaterThan(1000);
    }
  });
});

describe('字卡念的句子和新錄音（12/25）', () => {
  const spec = JSON.parse(readFileSync('data/card-fixes.json', 'utf8')) as { says: { lesson?: string; char: string; old: string; new: string }[] };
  const all = spec.says.filter((x) => !x.lesson); // 有寫 lesson 的只換那一課，在 card-say-reading-1226 驗
  const { entries } = loadVoiceManifest('.') as { entries: { text: string; zhuyin: string; file: string }[] };
  // 還沒開放的課（index ready:false，如康軒四上錄音未齊）不要求已有錄音；
  // 開放（ready:true）後自動全查（同 card-say-complete-1416）。
  const readyIds = new Set(
    (JSON.parse(readFileSync('public/content/index.json', 'utf8')) as {
      grades: { terms: { lessons: { id: string; ready: boolean }[] }[] }[];
    }).grades.flatMap((g) => g.terms.flatMap((x) => x.lessons)).filter((l) => l.ready).map((l) => l.id),
  );
  const recording = (lesson: string, text: string) => {
    const index = JSON.parse(readFileSync(`public/voice/${lesson}/index.json`, 'utf8')) as { files: Record<string, string> };
    return index.files[text] ?? '';
  };

  it('輕聲字先念詞再念字：舊句子在課文和錄音清單都沒有了，新句子每一課都有老師錄音', () => {
    const olds = new Set(all.map((x) => x.old));
    expect(olds.size).toBe(25);
    expect(lessons.flatMap((l) => l.chars.filter((c) => olds.has(c.say)).map((c) => `${l.id} ${c.say}`))).toEqual([]);
    expect(entries.filter((e) => olds.has(e.text)).map((e) => e.text)).toEqual([]);
    const news = new Map(all.map((x) => [x.new, x.char]));
    const cards = lessons.flatMap((l) => l.chars.filter((c) => news.get(c.say) === c.char).map((c) => ({ id: l.id, say: c.say })));
    expect(cards).toHaveLength(46); // 12/26：「曲」照課文〈詠鵝〉改念 ㄑㄩ，不再用「歌曲的曲」；看板卡 1548 康軒三上第2課「晃」搖搖晃晃的晃加 1 張，錄音借南一二下；看板卡 1550 康軒四上第11課「匙」鑰匙的匙加 1 張，ready:false 錄音未齊，開放後自動查
    for (const { id, say } of cards.filter((c) => readyIds.has(c.id))) expect(readFileSync(`public/voice/${recording(id, say)}`).length, `${id} ${say}`).toBeGreaterThan(1000);
  });

  it('單獨一個輕聲字不會放在句首（老師的聲音會吃掉）', () => {
    const alone = lessons.flatMap((l) => l.chars.filter((c) => c.zhuyin.startsWith('˙') && /^.，/.test(c.say)).map((c) => `${l.id} ${c.say}`));
    expect(alone).toEqual([]);
  });

  it('重錄的字，清單標的是現在的音；「劃破夜空」例句和測驗是同一段聲音', () => {
    const zhuyin = (text: string) => entries.find((e) => e.text === text)?.zhuyin;
    expect([zhuyin('劃破'), zhuyin('劃火柴'), zhuyin('劃破的劃')]).toEqual(['ㄏㄨㄚˊ ㄆㄛˋ', 'ㄏㄨㄚˊ ㄏㄨㄛˇ ㄔㄞˊ', 'ㄏㄨㄚˊ ㄆㄛˋ ˙ㄉㄜ ㄏㄨㄚˊ']);
    expect(zhuyin('剌，大剌剌的剌')).toBe('ㄌㄚˋ， ㄉㄚˋ ㄌㄚˋ ㄌㄚˋ ˙ㄉㄜ ㄌㄚˋ');
    const [sentence, quiz] = ['流星劃破夜空。', '流星劃破夜空'].map((t) => readFileSync(`public/voice/${recording('hanlin-g4-b-l09', t)}`));
    expect(sentence.equals(quiz)).toBe(true);
  });

  it('默寫空白提醒：畫面的字和錄音一樣，換下來的新詞也有錄音', () => {
    const screen = readFileSync('src/screens/DictationRecall.tsx', 'utf8');
    for (const text of ['還沒寫字喔！先寫寫看，記得多少寫多少。', '沒關係，等一下我們再寫一次。']) {
      expect(screen).toContain(`'${text}'`);
      expect(readFileSync(`public/voice/${recording('common', text)}`).length).toBeGreaterThan(1000);
    }
    for (const [lesson, word] of [['nani-g4-a-l09', '凶巴巴'], ['nani-g4-b-l01', '炸開'], ['nani-g3-a-l05', '死結'], ['nani-g3-b-l11', '枯萎']]) {
      expect(readFileSync(`public/voice/${recording(lesson, word)}`).length, word).toBeGreaterThan(1000);
    }
  });
});

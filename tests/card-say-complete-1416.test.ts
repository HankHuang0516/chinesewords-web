import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';
import type { Lesson } from '../src/data/types';

// 看板 #1416：字卡念的句子（say）要念完整「X的X」。
// 「麼」曾被定稿成只念「什麼」，老師念完就停、沒念到「的麼」。
// 這支檢查全數掃：每一張卡的 say 都要是「……的<字>」結尾，
// 而且錄音清單裡有這一句、注音音節數跟字數一樣多（念一半會少音節）。
// 例外只有下面幾張：say 只寫一個字，但錄音念的是「字，字的字」
// （注音 4 個音節），或「字，字」；新增例外要先確認錄音真的念完整。
const EXCEPTIONS = new Map([
  ['咧', 'ㄌㄧㄝˇ， ㄌㄧㄝˇ ˙ㄉㄜ ㄌㄧㄝˇ'],
  ['袪', 'ㄑㄩ， ㄑㄩ ˙ㄉㄜ ㄑㄩ'],
  ['塞', 'ㄙㄜˋ， ㄙㄜˋ ˙ㄉㄜ ㄙㄜˋ'],
  ['蒂', 'ㄉㄧˋ， ㄉㄧˋ ˙ㄉㄜ ㄉㄧˋ'],
  ['臨，臨', null],
  ['塞，塞', null],
]);

const lessons = readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson);
const cards = lessons.flatMap((l) => l.chars.map((c) => ({ id: l.id, char: c.char, say: c.say })));
// 補冊圖文先行、ready:false 未開放的課錄音還沒接齊：格式照掃，
// 「有錄音」只掃已開放的課；開放（ready:true）那一版就會被全數掃到。
const index = JSON.parse(readFileSync('public/content/index.json', 'utf8')) as
  { grades: { terms: { lessons: { id: string; ready: boolean }[] }[] }[] };
const readyIds = new Set(index.grades.flatMap((g) => g.terms.flatMap((t) => t.lessons))
  .filter((l) => l.ready).map((l) => l.id));
const readyCards = cards.filter((c) => readyIds.has(c.id));
const { entries } = loadVoiceManifest('.') as { entries: { text: string; zhuyin: string; file: string }[] };
const byText = new Map<string, typeof entries>();
for (const e of entries) byText.set(e.text, [...(byText.get(e.text) ?? []), e]);

const syllables = (zhuyin: string) => zhuyin.replace(/[，。！？、]/g, ' ').split(/\s+/).filter(Boolean).length;
const chars = (text: string) => text.replace(/[，。！？、]/g, '').length;

describe('字卡念完整「X的X」（看板 #1416）', () => {
  it('「麼」四張卡都念「什麼的麼」，有老師錄音', () => {
    const mo = cards.filter((c) => c.char === '麼');
    expect(mo.map((c) => c.id).sort()).toEqual(['hanlin-g1-b-l04', 'hanlin-g1-b-l12', 'k1-05', 'nani-g1-a-l05']);
    for (const c of mo) expect(c.say, c.id).toBe('什麼的麼');
    const rec = byText.get('什麼的麼') ?? [];
    expect(rec.length).toBeGreaterThan(0);
    for (const e of rec) expect(syllables(e.zhuyin)).toBe(chars(e.text));
  });

  it('全數掃：每一張卡的 say 都是「……的<字>」，例外只有清單上那幾張', () => {
    const bad = cards.filter((c) => !c.say.endsWith(`的${c.char}`) && !EXCEPTIONS.has(c.say))
      .map((c) => `${c.id} ${c.char} ${c.say}`);
    expect(bad).toEqual([]);
    // 例外清單不能留著沒用到的，免得舊的只念一半資料混進來
    const used = new Set(cards.map((c) => c.say));
    expect([...EXCEPTIONS.keys()].filter((s) => !used.has(s))).toEqual([]);
  });

  it('全數掃：每一句 say 都有錄音，注音音節數跟字數一樣（念一半會被擋）', () => {
    const bad: string[] = [];
    for (const say of new Set(readyCards.map((c) => c.say))) {
      const rec = byText.get(say) ?? [];
      if (!rec.length) { bad.push(`${say} 沒有錄音`); continue; }
      const want = EXCEPTIONS.get(say);
      for (const e of rec) {
        if (want) { if (e.zhuyin !== want) bad.push(`${say} 注音 ${e.zhuyin}`); }
        else if (syllables(e.zhuyin) !== chars(say)) bad.push(`${say} 注音 ${e.zhuyin} 音節數不對`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('定稿清單裡輕聲字的 new 都是「X的X」，不會再改成只念詞', () => {
    const spec = JSON.parse(readFileSync('data/card-fixes.json', 'utf8')) as
      { says: { lesson?: string; char: string; old: string; new: string }[] };
    const bad = spec.says.filter((r) => !r.lesson && !r.new.endsWith(`的${r.char}`))
      .map((r) => `${r.char} ${r.old} -> ${r.new}`);
    expect(bad).toEqual([]);
  });
});

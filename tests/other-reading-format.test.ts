// 2026-12-23：正式站翰林二年級、南一三年級 47 課 123 個字，按「另一個讀音」整頁變空白
// （資料只寫了音 'ㄋㄢˋ'，畫面照 [音, 詞] 拆，words.join is not a function）。
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadLesson, otherReadingPairs } from '../src/data/load';

const files = readdirSync('public/content').filter((f) => /^(k1b?-\d+|(hanlin|nani)-g\d-[ab]-l\d+)\.json$/.test(f));
afterEach(() => vi.unstubAllGlobals());

describe('另一個讀音', () => {
  it('兩種寫法都變成 [音, 詞]', () => {
    expect(otherReadingPairs(['ㄋㄢˋ'])).toEqual([['ㄋㄢˋ', []]]);
    expect(otherReadingPairs([['˙ㄏㄜ', ['薄荷']], ['ㄉㄤˋ', []]])).toEqual([['˙ㄏㄜ', ['薄荷']], ['ㄉㄤˋ', []]]);
    expect(otherReadingPairs(undefined)).toEqual([]);
    expect(otherReadingPairs(['', [], [null], ['ㄅㄚ', null]])).toEqual([['ㄅㄚ', []]]);
  });

  it('全站每一課、每一個字都拆得開，音不會只剩半個', () => {
    let entries = 0;
    for (const f of files) for (const c of JSON.parse(readFileSync(`public/content/${f}`, 'utf-8')).chars) {
      const pairs = otherReadingPairs(c.otherReadings);
      expect(pairs.length, `${f} ${c.char}`).toBe((c.otherReadings ?? []).length);
      for (const [z, words] of pairs) {
        entries++;
        expect(() => words.join('、'), `${f} ${c.char}`).not.toThrow();
        // 例詞那一格不能放注音（翰林六年級曾經顯示成「ㄏㄨㄤˋ：ㄏㄨㄤˇ」），也不能跟本音重複
        expect(words.filter((w) => /^[˙ㄅ-ㄩˊˇˋ]+$/.test(w)), `${f} ${c.char}`).toEqual([]);
        // 只有音、沒有詞，小朋友點開不知道怎麼用（2026-12-26 巡檢：226 個）
        expect(words.length, `${f} ${c.char} ${z}`).toBeGreaterThan(0);
        expect(z, `${f} ${c.char}`).toMatch(/^˙?[ㄅ-ㄩ]{1,3}[ˊˇˋ]?$/);
      }
    }
    expect(files.length).toBe(292);
    expect(entries).toBeGreaterThan(300);
  });

  it('進課時就轉好（畫面拿到的不會是單獨一個音）', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const name = String(url).split('/').pop()!;
      return files.includes(name)
        ? new Response(readFileSync(`public/content/${name}`, 'utf-8'), { status: 200, headers: { 'content-type': 'application/json' } })
        : new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
    }));
    const lesson = await loadLesson('hanlin-g2-a-l01');
    expect(lesson.chars.find((c) => c.char === '難')!.otherReadings).toEqual([['ㄋㄢˋ', ['災難', '難民']]]);
  });
});

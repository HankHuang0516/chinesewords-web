import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wordLengths } from '../src/story/segment.mjs';
import { buildStoryWords } from '../scripts/gen-story-words.mjs';

const list = JSON.parse(readFileSync('src/story/story-words.json', 'utf8')) as string[];
const words = new Set(list);
const cut = (text: string, dict: ReadonlySet<string> = words) => {
  const chars = [...text];
  let at = 0;
  return wordLengths(chars, dict).map((n) => chars.slice(at, (at += n)).join(''));
};

describe('故事書換行不拆詞', () => {
  it('「什麼」「右手」「左手」是一個詞', () => {
    expect(cut('左手上，右手下。')).toEqual(['左手', '上', '，', '右手', '下', '。']);
    expect(cut('你說什麼？')).toContain('什麼');
    // 沒有詞表時一個字一段（舊的行為），所以這個測試真的在查詞表
    expect(cut('右手', new Set())).toEqual(['右', '手']);
  });

  it('每一頁故事都用得上，詞表跟著故事更新（改了故事請跑 node scripts/gen-story-words.mjs）', () => {
    // 詞庫（不含 Node 內建斷詞，換版本結果才一樣）切出來的詞幾乎都在詞表裡；
    // 少數（目前 23 個）是併進更順的切法（不／難→不難 變成 一點也不／難）。新增一冊沒重跑會一次多出幾十個。
    const missing = buildStoryWords(false).filter((w) => !words.has(w) && !list.some((x) => x.includes(w)));
    expect(missing.length, missing.join('、')).toBeLessThan(45);
    let pages = 0;
    for (const file of readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f))) {
      for (const { text } of JSON.parse(readFileSync(`public/content/${file}`, 'utf8')).story?.pages ?? []) {
        pages += 1;
        expect(cut(text).join('')).toBe(text);
      }
    }
    expect(pages).toBeGreaterThan(1500);
  });
});

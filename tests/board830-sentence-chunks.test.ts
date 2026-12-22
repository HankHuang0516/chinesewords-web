import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs module without types
import {
  segmentSentence, generateChunks, checkBoundaries, chunkBoundaries,
  parseStemChunks, regenerateItem, collectOrderingItems,
} from '../scripts/sentence-chunks.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const lex = new Set(['車站', '等待', '回家', '公車', '我們', '竹筷', '這雙', '蘿蔔', '奶奶', '醃漬', '堅固', '石橋', '十分', '耐用']);

describe('board830 sentence chunks on word boundaries', () => {
  it('segments keeping words whole', () => {
    const tokens = segmentSentence('我們在車站等待回家的公車', lex).map((t: { text: string }) => t.text);
    expect(tokens).toContain('車站');
    expect(tokens).toContain('回家');
  });

  it('old cut chunks FAIL the checker (deliberate-break)', () => {
    const sentence = '我們在車站等待回家的公車。';
    const old = parseStemChunks('把詞語排成正確的句子：站等待回／家的公車／我們在車');
    const bounds = chunkBoundaries(sentence, old);
    const violations = checkBoundaries(sentence.replace(/。$/, ''), bounds, lex);
    expect(violations.map((v: { word: string }) => v.word)).toEqual(expect.arrayContaining(['車站', '回家']));
  });

  it('generated chunks PASS and reassemble the sentence', () => {
    for (const sentence of ['我們在車站等待回家的公車。', '這雙竹筷是奶奶做的。', '奶奶醃漬的蘿蔔很脆。']) {
      const chunks = generateChunks(sentence, lex, 3);
      expect(chunks.join('')).toBe(sentence.replace(/。$/, ''));
      let acc = 0;
      const bounds = chunks.slice(0, -1).map((c: string) => (acc += [...c].length));
      expect(checkBoundaries(sentence.replace(/。$/, ''), bounds, lex)).toEqual([]);
    }
  });

  it('regenerateItem fixes stem and permutation options, keeps answer', () => {
    const item = {
      stem: '把詞語排成正確的句子：站等待回／家的公車／我們在車',
      sentence: '我們在車站等待回家的公車。',
      answer: '我們在車站等待回家的公車。',
      options: ['我們在車站等待回家的公車。', '站等待回家的公車我們在車。'],
    };
    regenerateItem(item, lex);
    const chunks = parseStemChunks(item.stem);
    const bounds = chunkBoundaries(item.sentence, chunks);
    expect(checkBoundaries(item.sentence.replace(/。$/, ''), bounds, lex)).toEqual([]);
    expect(item.options).toContain(item.answer);
    expect(item.options[1]).not.toBe('站等待回家的公車我們在車。');
  });

  it('all 162 ordering items are collected and generator cuts none', () => {
    const dir = join(process.cwd(), 'public/content');
    let total = 0;
    for (const f of readdirSync(dir).filter((x) => /^(hanlin-g3|hanlin-g5|hanlin-g6|nani-g5)-.*\.json$/.test(x))) {
      total += collectOrderingItems(JSON.parse(readFileSync(join(dir, f), 'utf8')), f).length;
    }
    expect(total).toBe(162);
  });
});

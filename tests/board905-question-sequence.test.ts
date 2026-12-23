import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dedupeQuestions, flowSentences, questionSequence } from '../src/data/question-sequence';

// 看板 #905：同一輪不重複、相鄰不同題（含重洗牌邊界）、1/2 題邊界。
function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1103515245 + 12345) >>> 0;
    return s / 0x100000000;
  };
}

describe('#905 questionSequence', () => {
  it('k1-01「拍」拼詞→拼句不再連續同題（修前：拍手→拍一拍→拍一拍）', () => {
    const lesson = JSON.parse(readFileSync('public/content/k1-01.json', 'utf8'));
    const pai = lesson.chars.find((c: { char: string }) => c.char === '拍');
    const words = dedupeQuestions(pai.words, (w: { w: string }) => w.w);
    const wordTexts = new Set(words.map((w: { w: string }) => w.w));
    const sentences = dedupeQuestions(pai.sentences, (s: { text: string }) => s.text)
      .filter((s: { text: string }) => !wordTexts.has(s.text));
    const seq = [...words.map((w: { w: string }) => w.w), ...sentences.map((s: { text: string }) => s.text)];
    expect(seq).toEqual(['拍手', '拍一拍']);
    for (let i = 1; i < seq.length; i += 1) expect(seq[i]).not.toBe(seq[i - 1]);
  });

  it('大量種子：同一輪 exact 重複 0、相鄰同 prompt 0、wrap 邊界同題 0', () => {
    for (let seed = 1; seed <= 2000; seed += 1) {
      const rand = seededRandom(seed);
      const pool = ['拍一拍', '拍手', '左手', '右手', '你拍'];
      const items = Array.from({ length: 5 + Math.floor(rand() * 8) }, () => {
        const sentence = pool[Math.floor(rand() * pool.length)];
        const blank = Math.floor(rand() * 3);
        return { sentence, blank, answer: sentence[blank] ?? sentence[0] };
      });
      const seq = questionSequence(items, (i) => `${i.sentence}|${i.blank}|${i.answer}`, (i) => i.sentence);
      const exact = seq.map((i) => `${i.sentence}|${i.blank}|${i.answer}`);
      expect(new Set(exact).size).toBe(exact.length);
      for (let i = 1; i < seq.length; i += 1) {
        if (new Set(seq.map((x) => x.sentence)).size > 1) {
          expect(seq[i].sentence).not.toBe(seq[i - 1].sentence);
        }
      }
      if (seq.length > 2 && new Set(seq.map((x) => x.sentence)).size > 1) {
        expect(seq[0].sentence).not.toBe(seq[seq.length - 1].sentence);
      }
    }
  });

  it('故意塞重複：exact 同題只留一筆（舊邏輯照出會重複）', () => {
    const items = [
      { sentence: '拍一拍', blank: 0, answer: '拍' },
      { sentence: '拍一拍', blank: 0, answer: '拍' },
      { sentence: '拍手', blank: 0, answer: '拍' },
      { sentence: '拍一拍', blank: 2, answer: '拍' },
    ];
    const seq = questionSequence(items, (i) => `${i.sentence}|${i.blank}|${i.answer}`, (i) => i.sentence);
    // 首尾同句（重洗牌邊界）捨尾端過剩：只剩前兩題
    expect(seq.map((i) => `${i.sentence}|${i.blank}`)).toEqual(['拍一拍|0', '拍手|0']);
  });

  it('穩定排序：只在相鄰衝突時換位，不整組重排（cw#510 audit 對不上現題）', () => {
    // k1-01 測驗2 原順序：同句「左手上，右手下」在第 3、4 題相鄰，
    // 只把第 5 題提前到第 4 位，其餘照原順序（分桶重排會把同句搬到最前）。
    const items = [
      { sentence: '你拍手，他也拍手', blank: 4, answer: '他' },
      { sentence: '他也拍手', blank: 1, answer: '也' },
      { sentence: '左手上，右手下', blank: 2, answer: '上' },
      { sentence: '左手上，右手下', blank: 6, answer: '下' },
      { sentence: '拍一下', blank: 2, answer: '下' },
    ];
    const seq = questionSequence(items, (i) => `${i.sentence}|${i.blank}|${i.answer}`, (i) => i.sentence);
    expect(seq.map((i) => i.answer)).toEqual(['他', '也', '上', '下', '下']);
    expect(seq[0].sentence).toBe('你拍手，他也拍手');
    for (let i = 1; i < seq.length; i += 1) expect(seq[i].sentence).not.toBe(seq[i - 1].sentence);
  });

  it('1 題、2 題邊界不當機不無限迴圈；答錯複習不緊接重出', () => {
    expect(questionSequence(['拍一拍'], (x) => x)).toEqual(['拍一拍']);
    expect(questionSequence(['拍一拍', '拍一拍'], (x) => x)).toEqual(['拍一拍']);
    expect(questionSequence(['拍一拍', '拍手'], (x) => x)).toEqual(['拍一拍', '拍手']);
    // 上一題（答錯要複習的題）傳 previousKey：下一題不得緊接同題（有其他題時）
    expect(questionSequence(['拍一拍', '拍手'], (x) => x, (x) => x, '拍一拍')).toEqual(['拍手', '拍一拍']);
    // 只剩該題時具名例外：照出那 1 題
    expect(questionSequence(['拍一拍'], (x) => x, (x) => x, '拍一拍')).toEqual(['拍一拍']);
  });
});

describe('#905 flowSentences 跨關去重入口', () => {
  const sentences = [{ text: '拍一拍' }];
  const wordTexts = new Set(['拍手', '拍一拍']);
  it('照流程做完拼詞：拼句同文濾掉（不連續同題，剩 0 題直接結束）', () => {
    expect(flowSentences(sentences, (s) => s.text, wordTexts, true)).toEqual([]);
  });
  it('跳關進拼句（筆順→拼句／拼詞未做完→拼句）：不濾光，btn-scatter 有題可出', () => {
    expect(flowSentences(sentences, (s) => s.text, wordTexts, false)).toEqual(sentences);
  });
});

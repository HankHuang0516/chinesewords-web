// 換行用的詞表：故事書用到的 2～4 個字的詞寫進 src/story/story-words.json，拼句的句子用到的寫進 src/story/sentence-words.json。
// 詞的來源：現有詞庫（排句題 sentence-chunks 那一份＋教育部辭典詞），辭典沒收的常用詞
// （想起、筆記本、星期六…）用 Node 內建的斷詞補。畫面只讀產生好的檔，不在手機上斷詞。
//   node scripts/gen-story-words.mjs     故事或拼句的句子改了就重跑一次
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadLexicon } from './sentence-chunks.mjs';
import { wordLengths } from '../src/story/segment.mjs';
import { readJsonShared } from './shared-data.mjs';

const json = (path) => readJsonShared(path);

// 詞庫裡混進來的片語，會把旁邊的詞切斷（背著書／包、說服務／…），不當成詞。
const NOT_WORDS = ['說什麼', '背著書', '說服務', '導遊說', '地點頭', '營營地', '成長長的', '需要水', '升上天', '在一', '了一', '有一', '那一', '他想', '能讓', '也最'];
const MORE_WORDS = ['一圈圈', '校門', '校門口', '好玩'];

const lessons = () => readdirSync('public/content').filter((f) => /-\d\d\.json$|-l\d\d\.json$/.test(f)).sort().map((f) => json(join('public/content', f)));
const storyTexts = () => lessons().flatMap((l) => (l.story?.pages ?? []).map((p) => p.text));
const sentenceTexts = () => lessons().flatMap((l) => l.chars.flatMap((c) => (c.sentences ?? []).map((s) => s.text)));

/** extra=false 只用詞庫（測試用：換 Node 版本結果也一樣）。 */
export const buildStoryWords = (extra = true) => buildWords(storyTexts(), extra);
export const buildSentenceWords = (extra = true) => buildWords(sentenceTexts(), extra);

function buildWords(pages, extra) {
  const lexicon = new Set(loadLexicon());
  const known = json('data/word-known.json');
  for (const w of [...known.dictionary, ...known.read, ...Object.keys(json('data/ruby-concised.json').words), ...Object.keys(json('data/ruby-word-overrides.json'))]) lexicon.add(w);
  // 太長的是整句或片語，留著會把整行黏在一起；標點不算詞。
  for (const w of [...lexicon]) if ([...w].length < 2 || [...w].length > 4 || /[^\u4e00-\u9fff]/.test(w)) lexicon.delete(w);
  if (extra) {
    const icu = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
    for (const text of pages) for (const { segment } of icu.segment(text)) if (/^[\u4e00-\u9fff]{2,4}$/.test(segment)) lexicon.add(segment);
  }
  for (const w of NOT_WORDS) lexicon.delete(w);
  for (const w of MORE_WORDS) lexicon.add(w);
  const used = new Set();
  for (const text of pages) {
    const chars = [...text];
    let at = 0;
    for (const n of wordLengths(chars, lexicon)) { if (n > 1) used.add(chars.slice(at, at + n).join('')); at += n; }
  }
  // 看板 #1199：MORE_WORDS 就算斷詞沒選到（今天真好玩→真好／玩）也要留著，
  // 分段檢查靠它擋「好｜玩」；出現在任一頁就保留，重跑不會洗掉。
  for (const w of MORE_WORDS) if (pages.some((text) => text.includes(w))) used.add(w);
  return [...used].sort();
}

if (process.argv[1]?.endsWith('gen-story-words.mjs')) {
  for (const [name, path, words] of [['故事詞', 'src/story/story-words.json', buildStoryWords()], ['拼句詞', 'src/story/sentence-words.json', buildSentenceWords()]]) {
    writeFileSync(path, `${JSON.stringify(words)}\n`);
    console.log(`${name} ${words.length} 個`);
  }
}

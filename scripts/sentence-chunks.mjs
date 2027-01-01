// Board #830: split sentence-ordering quiz stems on word boundaries.
// Phase 1 (this file): generator + checker only. Lesson data is rewritten
// in phase 2, after the mother card's ruby changes have merged, by running
// scripts/check-sentence-chunks.mjs --apply. Do not hand-edit quiz stems.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadSharedJson } from './shared-data.mjs';

const PUNCT = new Set([...'，。！？、；：「」『』（）…—·']);

/** Lexicon: zhuyin dictionary words + every lesson word/target in content. */
export function loadLexicon(root = process.cwd()) {
  const lex = new Set();
  try {
    const dict = loadSharedJson('data/zhuyin-dict.json', root);
    for (const w of Object.keys(dict.WD || {})) if (w.length >= 2) lex.add(w);
  } catch { /* lexicon from content only */ }
  const dir = join(root, 'public/content');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    let j;
    try { j = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) return o.forEach(walk);
      for (const k of ['w', 'word', 'target']) {
        if (typeof o[k] === 'string' && o[k].length >= 2 && o[k].length <= 8) lex.add(o[k]);
      }
      Object.values(o).forEach(walk);
    };
    walk(j);
  }
  lex.curated = loadCurated(root);
  return lex;
}

/**
 * Hand-reviewed cuts, sentence -> chunks. The lexicon alone reported "0 cut words"
 * while 40 of 162 sentences still split words it does not know (團／結合作, 層／巒疊翠),
 * because the checker and the generator shared the same word list. A reviewed cut always wins.
 */
export function loadCurated(root = process.cwd()) {
  const map = new Map();
  let rows = [];
  try { rows = JSON.parse(readFileSync(join(root, 'data/sentence-chunks.json'), 'utf8')).chunks; } catch { return map; }
  for (const row of rows) {
    const chunks = (typeof row === 'string' ? row : row.cut).split('／');
    // Default wrong orders. A natural cut can turn a "wrong" order into another valid sentence
    // (中午／學校的食堂／很熱鬧), so every sentence was read through; the exceptions carry their own list.
    chunks.wrong = (typeof row === 'string' ? null : row.wrong) || ['120', '021', '210'];
    map.set(chunks.join(''), chunks);
  }
  return map;
}

const tail = (c) => c.replace(/[，、；：]$/, '');
/** Sentence for one order of the chunks, e.g. "120"; the end mark follows the answer's. */
export function orderSentence(chunks, order, end = '') {
  return [...order].map((k, i, a) => (i === a.length - 1 ? tail(chunks[k]) : chunks[k])).join('') + end;
}

/** Shuffled stem order for a sentence: fixed per sentence, never the correct order. */
export function stemOrder(sentence) {
  let h = 0;
  for (const ch of sentence) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return ['120', '201', '021', '102', '210'][h % 5];
}

/** Rebuild stem and whole-sentence options from the reviewed cut. The answer and its place stay. */
export function applyCurated(item, chunks) {
  const sentence = itemSentence(item);
  const body = [...stemOrder(chunks.join(''))].map((k) => chunks[k]).join('／');
  item.stem = /「[^」]+」/.test(item.stem) ? item.stem.replace(/「[^」]+」/, `「${body}」`) : item.stem.replace(/：.+$/, `：${body}`);
  const at = Array.isArray(item.options) ? item.options.indexOf(item.answer) : -1;
  if (at >= 0 && item.answer === sentence && item.options.length === 4) {
    const end = (/[。！？]$/.exec(sentence) || [''])[0];
    const wrong = chunks.wrong.map((o) => orderSentence(chunks, o, end));
    item.options = item.options.map((_, i) => (i === at ? item.answer : wrong[i < at ? i : i - 1]));
  }
  return item;
}

/**
 * Segment a sentence into words. Dynamic programming that prefers covering
 * characters with multi-character lexicon words (score grows with length^2),
 * so 車站/等待/回家 stay whole instead of being cut between characters.
 * Punctuation is its own token and always a legal boundary after it.
 * Returns [{text, start, end}] with end exclusive, covering the sentence.
 */
export function segmentSentence(sentence, lexicon) {
  const s = [...sentence];
  const n = s.length;
  const best = new Array(n + 1).fill(-Infinity);
  const prev = new Array(n + 1).fill(-1);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    if (best[i] === -Infinity) continue;
    // single character token
    const single = PUNCT.has(s[i]) ? 5 : 1;
    if (best[i] + single > best[i + 1]) { best[i + 1] = best[i] + single; prev[i + 1] = i; }
    // lexicon word tokens
    let w = '';
    for (let j = i; j < Math.min(n, i + 8); j++) {
      w += s[j];
      if (w.length >= 2 && lexicon.has(w)) {
        const score = best[i] + w.length * w.length * 10;
        if (score > best[j + 1]) { best[j + 1] = score; prev[j + 1] = i; }
      }
    }
  }
  const tokens = [];
  for (let end = n; end > 0;) {
    const start = prev[end];
    tokens.unshift({ text: s.slice(start, end).join(''), start, end });
    end = start;
  }
  return tokens;
}

/** Legal cut positions: token boundaries, excluding 0 and sentence end. */
export function wordBoundaries(sentence, lexicon) {
  return segmentSentence(sentence, lexicon).slice(0, -1).map((t) => t.end);
}

/**
 * Check chunk boundaries (positions in the sentence, in characters) do not
 * fall inside a word. Returns list of violations {at, word}.
 */
export function checkBoundaries(sentence, boundaries, lexicon) {
  const tokens = segmentSentence(sentence, lexicon);
  const legal = new Set(tokens.map((t) => t.end));
  const violations = [];
  for (const at of boundaries) {
    if (at <= 0 || at >= [...sentence].length) continue;
    if (!legal.has(at)) {
      const word = tokens.find((t) => at > t.start && at < t.end);
      violations.push({ at, word: word ? word.text : '?' });
    }
  }
  return violations;
}

/**
 * Generate `count` chunks by cutting only on word boundaries, choosing the
 * boundaries that keep chunk lengths as balanced as possible.
 * The trailing sentence-final punctuation is dropped (stems omit it).
 */
export function generateChunks(sentence, lexicon, count = 3) {
  const core = sentence.replace(/[。！？]$/, '');
  const curated = lexicon.curated?.get(core);
  if (curated) return [...curated];
  const len = [...core].length;
  const bounds = wordBoundaries(core, lexicon).filter((b) => b > 0 && b < len);
  if (bounds.length < count - 1) return [core];
  let bestCombo = null;
  let bestCost = Infinity;
  const choose = (startIdx, chosen) => {
    if (chosen.length === count - 1) {
      const cuts = [0, ...chosen, len];
      const lens = cuts.slice(1).map((c, i) => c - cuts[i]);
      const ideal = len / count;
      const cost = lens.reduce((a, l) => a + (l - ideal) ** 2, 0);
      if (cost < bestCost) { bestCost = cost; bestCombo = [...chosen]; }
      return;
    }
    for (let i = startIdx; i < bounds.length; i++) {
      chosen.push(bounds[i]);
      choose(i + 1, chosen);
      chosen.pop();
    }
  };
  choose(0, []);
  const cuts = [0, ...bestCombo, len];
  const chars = [...core];
  return cuts.slice(1).map((c, i) => chars.slice(cuts[i], c).join(''));
}

/** Parse a stem's shuffled chunks. Returns null when not an ordering stem. */
export function parseStemChunks(stem) {
  if (typeof stem !== 'string' || !stem.includes('／') || !stem.includes('排成')) return null;
  const quoted = stem.match(/「([^」]+)」/);
  const afterColon = stem.match(/：(.+)$/);
  const body = quoted ? quoted[1] : afterColon ? afterColon[1] : null;
  if (!body || !body.includes('／')) return null;
  return body.split('／').map((p) => p.trim()).filter(Boolean);
}

/**
 * Boundaries implied by existing chunks, in sentence order. Chunks are
 * shuffled in the stem; locate each in the sentence (ignoring a trailing
 * punctuation mark on the chunk) to recover cut positions.
 */
export function chunkBoundaries(sentence, chunks) {
  const core = sentence.replace(/[。！？]$/, '');
  const located = [];
  for (const chunk of chunks) {
    const bare = chunk.replace(/[，。！？、；：]$/, '');
    const at = core.indexOf(bare);
    if (at < 0) return null;
    located.push({ at, len: [...chunk].length });
  }
  located.sort((a, b) => a.at - b.at);
  return located.slice(0, -1).map((c) => c.at + c.len);
}

/** Permutation of chunks as they appear in the stem, by sentence position. */
export function chunkPermutation(sentence, chunks) {
  const core = sentence.replace(/[。！？]$/, '');
  return chunks
    .map((chunk, i) => ({ i, at: core.indexOf(chunk.replace(/[，。！？、；：]$/, '')) }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.i);
}

/** Rebuild a stem with word-boundary chunks, keeping format and shuffle. */
export function regenerateStem(stem, sentence, lexicon) {
  const old = parseStemChunks(stem);
  if (!old) return stem;
  const fresh = generateChunks(sentence, lexicon, old.length);
  if (fresh.length !== old.length) return stem;
  const perm = chunkPermutation(sentence, old);
  // perm[k] = stem index of the k-th chunk in sentence order; invert it.
  const shuffled = new Array(old.length);
  perm.forEach((stemIdx, sentenceIdx) => { shuffled[stemIdx] = fresh[sentenceIdx]; });
  const body = shuffled.join('／');
  if (/「[^」]+」/.test(stem)) return stem.replace(/「[^」]+」/, `「${body}」`);
  return stem.replace(/：.+$/, `：${body}`);
}

/** Collect ordering-quiz items from parsed lesson JSON. */
export function collectOrderingItems(json, file = '') {
  const items = [];
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach(walk);
    if (typeof o.stem === 'string' && parseStemChunks(o.stem) && (typeof o.sentence === 'string' || (typeof o.answer === 'string' && [...o.answer].length > 4))) {
      items.push({ file, item: o });
    }
    Object.values(o).forEach(walk);
  };
  walk(json);
  return items;
}

/** Sentence for an item: explicit field, else the full-sentence answer. */
export function itemSentence(item) {
  if (typeof item.sentence === 'string') return item.sentence;
  if (typeof item.answer === 'string' && [...item.answer].length > 4) return item.answer;
  return null;
}

/**
 * Regenerate stem and any options that are permutations of the old chunks
 * (options must follow the new chunks or they keep teaching the cut words).
 * Mutates and returns the item; answer/sentence/ruby are untouched.
 */
export function regenerateItem(item, lexicon) {
  const sentence = itemSentence(item);
  const old = parseStemChunks(item.stem);
  if (!sentence || !old) return item;
  const curated = lexicon.curated?.get(sentence.replace(/[。！？]$/, ''));
  if (curated) return applyCurated(item, curated);
  const fresh = generateChunks(sentence, lexicon, old.length);
  if (fresh.length !== old.length) return item;
  item.stem = regenerateStem(item.stem, sentence, lexicon);
  if (Array.isArray(item.options)) {
    const core = sentence.replace(/[。！？]$/, '');
    const perms = new Map();
    const permute = (arr, prefix = []) => {
      if (!arr.length) {
        const perm = chunkPermutation(sentence, old);
        const joined = prefix.map((i) => old[i]).join('');
        const rebuilt = prefix.map((i) => fresh[perm.indexOf(i)]).join('');
        perms.set(joined, rebuilt);
        perms.set(joined + '。', rebuilt + '。');
        return;
      }
      arr.forEach((v, i) => permute([...arr.slice(0, i), ...arr.slice(i + 1)], [...prefix, v]));
    };
    permute(old.map((_, i) => i));
    item.options = item.options.map((o) => perms.get(o) ?? o);
    // The correct option must remain exactly the sentence.
    item.options = item.options.map((o) => (o.replace(/[。！？]$/, '') === core ? sentence : o));
  }
  return item;
}

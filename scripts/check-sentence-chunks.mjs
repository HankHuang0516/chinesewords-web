// Board #830: report / fix sentence-ordering stems that cut inside a word.
//   node scripts/check-sentence-chunks.mjs           report only, exit 1 if any cut
//   node scripts/check-sentence-chunks.mjs --apply   rewrite stems on word boundaries
// Phase 1 ships the checker + generator; --apply runs in phase 2 after the
// mother card merges (same 93 lesson files), so this is intentionally not
// wired into `npm test` yet: current data still has cuts and would go red.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  loadLexicon, parseStemChunks, chunkBoundaries, checkBoundaries,
  generateChunks, regenerateItem, itemSentence, collectOrderingItems, applyCurated,
} from './sentence-chunks.mjs';

const apply = process.argv.includes('--apply');
const root = process.cwd();
const lexicon = loadLexicon(root);
const dir = join(root, 'public/content');
const files = readdirSync(dir)
  .filter((f) => /^(hanlin-g3|hanlin-g4|hanlin-g5|hanlin-g6|nani-g5)-.*\.json$/.test(f))
  .sort();

let total = 0;
let cutItems = 0;
let cutBounds = 0;
let generatedCut = 0;
let unreviewed = 0;   // no hand-reviewed cut in data/sentence-chunks.json, or the stem does not follow it
const byBook = {};

for (const f of files) {
  const path = join(dir, f);
  const json = JSON.parse(readFileSync(path, 'utf8'));
  const items = collectOrderingItems(json, f);
  let changed = false;
  for (const { item } of items) {
    total++;
    const book = f.split('-').slice(0, 2).join('-');
    byBook[book] = (byBook[book] || 0) + 1;
    const chunks = parseStemChunks(item.stem);
    const sentence = itemSentence(item);
    const bounds = chunkBoundaries(sentence, chunks);
    const curated = lexicon.curated.get(sentence.replace(/[。！？]$/, ''));
    const badCurated = !curated || curated.length !== 3 || curated.some((c) => /^[，。！？、；：]/.test(c));
    // The item must be exactly what the reviewed cut produces: shuffled stem, one right option, reviewed wrong ones.
    if (badCurated || JSON.stringify(applyCurated(structuredClone(item), curated)) !== JSON.stringify(item)) {
      unreviewed++;
      if (!apply && unreviewed <= 10) console.log(`${badCurated ? 'NO REVIEWED CUT' : 'NOT AS REVIEWED'} ${f} ${chunks.join('／')} | ${sentence}`);
    }
    const violations = curated ? [] : bounds ? checkBoundaries(sentence.replace(/[。！？]$/, ''), bounds, lexicon) : [{ at: -1, word: 'unlocated' }];
    if (violations.length) {
      cutItems++;
      cutBounds += violations.length;
      if (!apply && cutItems <= 10) {
        console.log(`CUT ${f} ${item.stem} | ${sentence} | inside: ${violations.map((v) => v.word).join(',')}`);
      }
    }
    // Generator self-check: freshly generated chunks must never cut a word.
    const fresh = generateChunks(sentence, lexicon, chunks.length);
    const freshBounds = [];
    let acc = 0;
    for (const c of fresh.slice(0, -1)) { acc += [...c].length; freshBounds.push(acc); }
    if (!curated && checkBoundaries(sentence.replace(/[。！？]$/, ''), freshBounds, lexicon).length) generatedCut++;
    if (apply) {
      const before = JSON.stringify(item);
      regenerateItem(item, lexicon);
      if (JSON.stringify(item) !== before) changed = true;
    }
  }
  if (apply && changed) writeFileSync(path, JSON.stringify(json, null, 1) + '\n');
}

console.log(`ordering items: ${total} (${Object.entries(byBook).map(([k, v]) => `${k} ${v}`).join(' / ')})`);
console.log(`cut items: ${cutItems}, cut boundaries: ${cutBounds}`);
console.log(`generator self-check cut items: ${generatedCut}`);
console.log(`not following a reviewed cut: ${unreviewed}`);
if (apply) console.log('applied: stems regenerated on word boundaries; re-run without --apply to verify 0');
process.exit(!apply && (cutItems > 0 || unreviewed > 0) ? 1 : 0);

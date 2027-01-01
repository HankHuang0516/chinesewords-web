// 看板卡 1571 第 2 點：可從課卡算出的檔不存 git、不由各冊 PR 提交，
// 建置／測試／dev 前自動產生（package.json prebuild/pretest/predev）。
// 產生：src/story/story-words.json、src/story/sentence-words.json、
//       src/speech/say-reading-exceptions.json
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sha9 = (text) => createHash('sha256').update(text).digest('hex').slice(0, 9);
console.log(`gen-derived node ${process.version}`);
import { buildStoryWords, buildSentenceWords } from './gen-story-words.mjs';
import { sayReadingAudit } from './board1060-say-readings.mjs';

for (const [name, path, words] of [
  ['故事詞', 'src/story/story-words.json', buildStoryWords()],
  ['拼句詞', 'src/story/sentence-words.json', buildSentenceWords()],
]) {
  const text = `${JSON.stringify(words)}\n`;
  writeFileSync(path, text);
  console.log(`${name} ${words.length} 個 sha256:${sha9(text)} → ${path}`);
}

const audit = sayReadingAudit('.');
const sorted = Object.fromEntries(
  Object.entries(audit.exceptions).sort(([a], [b]) => a.localeCompare(b, 'zh-Hant')),
);
const sayText = `${JSON.stringify(sorted, null, 2)}\n`;
writeFileSync('src/speech/say-reading-exceptions.json', sayText);
console.log(`say sha256:${sha9(sayText)}`);
console.log(
  `say 例外 ${Object.keys(sorted).length} 筆（全量 ${audit.total}＝一致 ${audit.agree}` +
  `＋衝突修正 ${audit.conflicts.length}＋無法確認不播 ${audit.unknown.length}）` +
  ' → src/speech/say-reading-exceptions.json',
);

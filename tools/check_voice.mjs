// The lightweight catalogs are derived from the reviewed inventory, not hand maintained.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import ts from 'typescript';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';
import { voiceMappingProblems, wrongCardProblems } from '../scripts/voice-mapping-guard.mjs';
import { voiceIndexVersion } from '../scripts/voice-index-version.mjs';
import { parseMp3Frames } from './mp3-frames.mjs';

const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const files = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true })
  .flatMap(d => d.isDirectory() ? files(path.join(dir, d.name)) : [path.join(dir, d.name)]) : [];
const { entries } = loadVoiceManifest('.');
const fallback = json('docs/voice/allowed-fallback.json');
const allowed = new Set(fallback.texts);
const problems = [];
const warn = message => console.warn('WARN', message);
const scopePattern = /^(common|k1b?-\d{2}|(kangxuan|nani|hanlin)-g[1-6]-[ab]-l\d{2})$/;
// card＝選錯字時念的單字（看板 #1060，文字寫成「字（注音）」）：上千支，選錯才用到，不排進預先下載。
const kinds = new Set(['char', 'char_done', 'word', 'sentence', 'quiz', 'story', 'prompt', 'card']);
const first = new Set(), names = new Set(), voiced = new Set();
const catalogs = new Map();
const totals = new Map();
const catalog = scope => {
  if (!catalogs.has(scope)) catalogs.set(scope, { version: '', files: Object.create(null), warm: [] });
  return catalogs.get(scope);
};
const offlineArg = process.argv.find(x => x.startsWith('--tree-inventory='));
const offlineTree = offlineArg && new Map(json(offlineArg.split('=')[1]).map(x => [x.path, x.size]));
const writing = process.argv.includes('--write-indexes');
const allowMissing = process.argv.includes('--allow-missing');
const probe = !writing && !offlineTree && !process.argv.includes('--ci-baseline') && spawnSync('ffprobe', ['-version']).status === 0;
let missing = 0;
// 待錄音條目逐筆登記在 source-registry pendingIds（status=pending-generation，如康軒二上498筆）：
// 缺檔不算未解釋問題，但逐筆列名、筆數由 check-source-registry 對帳；未登記的缺檔照常擋。
const pendingIds = new Set((json('docs/source-registry.json').declarations ?? [])
  .filter(d => d.kind === 'voice' && d.status === 'pending-generation').flatMap(d => d.pendingIds ?? []));
let pendingMissing = 0;
let bytes = 0;
// 看板 #639：逐段全數 frame 解析計數（distinct 檔、索引條目、總 frames）。
let decodedFiles = 0;
let decodedFrames = 0;
let decodedMaxDuration = 0;
let longStoryFiles = 0;
const decodedNames = new Set();
const audioHashes = new Map();
for (const e of entries) {
  const { id, file, text, zhuyin, kind, lesson } = e;
  if (first.has(id) || names.has(file) || voiced.has(text)) problems.push(`重複：${id} ${file}`);
  first.add(id); names.add(file); voiced.add(text);
  if (!scopePattern.test(lesson) || !kinds.has(kind) || !/^[a-z0-9-]+$/.test(id) ||
      file !== `public/voice/${lesson}/${id}.mp3` || !text?.trim() || !zhuyin?.trim()) {
    problems.push(`欄位錯誤：${id} ${file}`);
    continue;
  }
  const short = file.slice('public/voice/'.length);
  // 現在的程式不會播這兩種（12/30 正式站實測：答對念的是整句、學完一個字沒有另外念）：
  // 檔案留著，不預先下載，也不算進單課大小。
  const unplayed = kind === 'char_done' || text.startsWith('答對了！');
  for (const scope of new Set([lesson, ...(e.uses ?? []).map(u => u.lesson)])) {
    if (!scopePattern.test(scope)) { problems.push(`課程欄位錯誤：${id} ${scope}`); continue; }
    catalog(scope).files[text] = short;
    const uses = [ ...e.uses ?? [], { lesson, kind }];
    if (unplayed) continue;
    if (scope === 'common' ? lesson === 'common' && kind !== 'card' :
        uses.some(u => u.lesson === scope && ['char', 'word'].includes(u.kind))) {
      catalog(scope).warm.push(short);
    }
  }
  if (writing) continue;
  // 資產以 .mp3.b64 提交、合併時執行器 assets.decode 還原 mp3（connector 不能推二進位）：
  // mp3 不在時認同名 .b64，但須驗證 base64 可解且為 mp3，解碼後大小照常計入門檻。
  let size = offlineTree ? offlineTree.get(file) : (fs.existsSync(file) ? fs.statSync(file).size : undefined);
  let viaB64 = false;
  let audioBuf = null;
  if (size === undefined && !offlineTree && fs.existsSync(`${file}.b64`)) {
    const text64 = read(`${file}.b64`).replace(/\s/g, '');
    const buf = /^[A-Za-z0-9+/]+={0,2}$/.test(text64) ? Buffer.from(text64, 'base64') : Buffer.alloc(0);
    const isMp3 = buf.subarray(0, 3).toString('latin1') === 'ID3' ||
      (buf.length > 1 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
    if (isMp3) { size = buf.length; viaB64 = true; audioBuf = buf; }
  }
  if (size === undefined && offlineTree && offlineTree.has(`${file}.b64`)) {
    size = Math.floor(offlineTree.get(`${file}.b64`) * 3 / 4);
    viaB64 = true;
  }
  if (size === undefined) { if (pendingIds.has(id)) pendingMissing++; else { missing++; if (!allowMissing) problems.push(`缺檔：${id} ${file}`); } continue; }
  bytes += size;
  if (size <= 1024) problems.push(`檔案過小：${id} ${size} bytes`);
  if (size > 200_000) warn(`單檔超過 200 KB：${id} ${size} bytes`);
  if (!unplayed) totals.set(lesson, (totals.get(lesson) ?? 0) + size);
  // 看板 #639：每一支音檔全數走完 MP3 frames（含 --ci-baseline 與
  // .mp3.b64），截斷/壞 header/時長異常必失敗，不再只驗檔頭。
  if (!offlineTree && !decodedNames.has(file)) {
    decodedNames.add(file);
    const buf = audioBuf ?? fs.readFileSync(file);
    audioHashes.set(file, createHash('sha256').update(buf).digest('hex'));
    const parsed = parseMp3Frames(buf);
    // 「無法解析」只判能不能播：frame 全走完且時長 > 0。聲道/取樣率/
    // 時長上限是規格檢查，維持下方 ffprobe probe 的「音檔規格不符」，
    // 不混進 CI 基準（長故事頁可播但超過舊上限，不算解析失敗）。
    if (!parsed || !(parsed.duration > 0)) {
      problems.push(`音檔無法解析：${id}`);
    } else {
      decodedFiles += 1;
      decodedFrames += parsed.frames;
      decodedMaxDuration = Math.max(decodedMaxDuration, parsed.duration);
      if (kind === 'story' && parsed.duration > 30) longStoryFiles += 1;
    }
  }
  if (probe && !viaB64) {
    try {
      const { streams: [a], format } = JSON.parse(execFileSync('ffprobe', [
        '-v', 'error', '-select_streams', 'a:0', '-show_entries',
        'stream=codec_name,channels,sample_rate:format=duration', '-of', 'json', file,
      ], { encoding: 'utf8', timeout: 8000, stdio: ['ignore', 'pipe', 'ignore'] }));
      const duration = Number(format.duration);
      // 故事頁自然語速可較長（高年級一頁約 25s），不加速；其餘 kind 上限 15s。
      const maxDuration = kind === 'story' ? 30 : 15;
      if (a.codec_name !== 'mp3' || a.channels !== 1 || a.sample_rate !== '24000' || !(duration >= 0.2 && duration <= maxDuration)) {
        problems.push(`音檔規格不符：${id}`);
      }
    } catch { problems.push(`音檔無法解析：${id}`); }
  }
}
// 看板 #1029：同一句只差句尾標點時，索引 exact key 若指非老師錄音、
// 標點版是老師錄音，runtime exact 先命中會播到非老師；產索引時改指老師檔。
// 老師清單不在（舊分支）就跳過，不靜默改判定。
const teacherListPath = 'docs/voice/teacher-files-20261225.txt';
if (fs.existsSync(teacherListPath)) {
  const teacherFiles = new Set(read(teacherListPath).split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#')));
  for (const data of catalogs.values()) {
    for (const [text, file] of Object.entries(data.files)) {
      const bare = text.replace(/[。！？]+$/u, '');
      if (bare !== text && teacherFiles.has(file) && data.files[bare] && !teacherFiles.has(data.files[bare])) {
        data.files[bare] = file;
      }
    }
  }
}
// 看板 #1060：選錯字用「字（注音）」找錄音；別課老師字卡讀音一樣的直接借，不另存一份音檔。
{
  const { cards } = json('docs/voice/wrong-card-borrow.json');
  problems.push(...wrongCardProblems(entries, cards));
  const { files } = catalog('common');
  for (const [text, file] of Object.entries(cards)) if (!(text in files)) files[text] = file;
}
// 看板 #1057：文字/注音與音檔對應守衛（同音檔不同注音、生字頭尾、
// 已知錯音登記對帳）。錄音本身念錯結構抓不到，登記在
// docs/voice/known-wrong-recordings.json 等老師重錄。
{
  const knownWrong = json('docs/voice/known-wrong-recordings.json').items;
  problems.push(...voiceMappingProblems(entries, { hashes: audioHashes, knownWrong }));
  console.log(`對應守衛：${entries.length} 筆；已知錯音待重錄 ${knownWrong.length} 筆。`);
}
// 每一課的版本號只看這一課用到的錄音：文字對到哪個檔、檔案本身的內容。
// 別課換錄音時，這一課的網址不變，手機不必重新下載；同檔名換錄音時一定會變。
const audioHash = short => {
  const file = `public/voice/${short}`;
  if (!audioHashes.has(file)) {
    audioHashes.set(file, fs.existsSync(file) ? createHash('sha256').update(fs.readFileSync(file)).digest('hex')
      : fs.existsSync(`${file}.b64`) ? createHash('sha256').update(Buffer.from(read(`${file}.b64`), 'base64')).digest('hex') : 'missing');
  }
  return audioHashes.get(file);
};
for (const [scope, data] of catalogs) {
  const index = `public/voice/${scope}/index.json`;
  // --tree-inventory 只有檔名和大小，算不出音檔內容，版本號照現有的，只比其他欄位。
  data.version = offlineTree ? (fs.existsSync(index) ? json(index).version : '') : voiceIndexVersion(data, audioHash);
  const output = JSON.stringify(data) + '\n';
  if (writing) { fs.mkdirSync(path.dirname(index), { recursive: true }); fs.writeFileSync(index, output); }
  else if (!fs.existsSync(index) || read(index) !== output) problems.push(`索引需重產：${index}`);
}
if (!writing) {
  for (const file of (offlineTree ? Array.from(offlineTree.keys()) : files('public/voice'))) {
    if (file.endsWith('.mp3') && !names.has(file)) problems.push(`孤兒檔：${file}`);
  }
  for (const [scope, size] of totals) {
    if (scope === 'common' && size > 500_000) warn(`common 超過 0.5 MB：${size}`);
    if (scope !== 'common' && size > 2_500_000) problems.push(`單課超過 2.5 MB：${scope} ${size}`);
  }
}

// New runtime sources must be reviewed rather than silently getting a free fallback.
const dynamic = {
  'src/screens/CharFlow.tsx': ['data.say', "prompt", "prompt ?? ''", "recallActive ? '' : prompt ?? ''", 'word.w', 'sentence.text'],
  'src/screens/Quiz.tsx': ['prompt', 'OUT_OF_HEARTS', 'item.sentence', '`測驗做完了，得到 ${stars} 顆星！`', "phase === 'exhausted' || phase === 'finished' ? '' : prompt"],
  'src/screens/Storybook.tsx': ['pages[page].text'],
  // 看板 #637：題庫挑戰題幹為教材文字，點我聽以 TTS 回退朗讀。直接念 item.stem 會把選注音的答案念出來。
  'src/screens/QuizBank.tsx': ['quizBankSpeech(item)'],
  'src/screens/LessonMap.tsx': ['text'],
  'src/speech/usePromptSpeech.ts': ['text'],
  // 看板卡 1443：總複習先描寫喇叭念該字 data.say（與 CharFlow 同一來源）。
  'src/screens/ExamReview.tsx': ['data.say'],
};
const seenFallback = new Set();
function check(text, source) {
  if (!text || voiced.has(text)) return;
  if (allowed.has(text)) seenFallback.add(text);
  else problems.push(`未收錄且未允許回退：${source}：${text}`);
}
// 還沒開放的課（index ready:false，如康軒四下錄音未齊）不要求已有錄音；
// 開放（ready:true）後自動全查（同 scripts/voice-coverage.mjs 只算 ready 課）。
const readyIds = new Set(json('public/content/index.json').grades
  .flatMap(g => g.terms.flatMap(t => t.lessons)).filter(l => l.ready).map(l => l.id));
for (const file of files('public/content').filter(f => /\/(k1b?-\d\d|(kangxuan|nani|hanlin)-g[1-6]-[ab]-l\d\d)\.json$/.test(f))) {
  const lesson = json(file);
  if (!readyIds.has(lesson.id)) continue;
  for (const c of lesson.chars) {
    for (const text of [c.say, ...c.words.map(w => w.w), ...c.sentences.map(s => s.text)]) check(text, file);
  }
  for (const p of lesson.story.pages) check(p.text, file);
  for (const q of lesson.quizzes) {
    if (!Array.isArray(q.items)) { problems.push(`測驗格式異常：${file} 非 quiz.items 格式`); continue; }
    for (const item of q.items) {
      check(item.sentence, file);
      if (!fallback.quizClue || !Number.isInteger(item.blank) || !item.ruby?.[item.blank]) {
        problems.push(`測驗遮字設定不符：${file}`);
      }
    }
  }
}
for (const file of files('src').filter(f => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'))) {
  const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  const fixed = new Map();
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isStringLiteral(node.initializer)) {
      fixed.set(node.name.text, node.initializer.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  function calls(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const name = node.expression.text;
      const arg = node.arguments[{ say: 0, sayFeedback: 1, usePromptSpeech: 1, hintLocked: 0 }[name]];
      if (arg) {
        const scan = value => {
          if (ts.isStringLiteralLike(value)) check(value.text, file);
          else if (ts.isConditionalExpression(value) && name === 'hintLocked') { scan(value.whenTrue); scan(value.whenFalse); }
          else if (dynamic[file]?.includes(value.getText(ast))) {
            if (ts.isIdentifier(value) && fixed.has(value.text)) check(fixed.get(value.text), file);
          } else if (ts.isIdentifier(value) && fixed.has(value.text)) check(fixed.get(value.text), file);
          else problems.push(`新增語音來源須登記：${file}：${value.getText(ast)}`);
        };
        scan(arg);
      }
    }
    if (file.endsWith('feedback-manifest.ts') && ts.isStringLiteral(node) &&
        ts.isArrayLiteralExpression(node.parent)) check(node.text, file);
    ts.forEachChild(node, calls);
  }
  calls(ast);
}
for (let stars = 0; stars <= 3; stars++) check(`測驗做完了，得到 ${stars} 顆星！`, 'Quiz');
console.log(`待錄音缺檔（pendingIds 已登記）：${pendingMissing} 筆。`);
console.log(`Vivian: ${entries.length - missing - pendingMissing}/${entries.length} 筆；${catalogs.size} 份索引；音檔 ${bytes} bytes；${seenFallback.size} 條文字回退＋測驗遮字提示。`);
const indexEntries = [...catalogs.values()].reduce((n, c) => n + Object.keys(c.files).length, 0);
console.log(`逐段全數檢查：索引條目 ${indexEntries}；distinct 音檔 ${decodedNames.size}；frame 解析通過 ${decodedFiles} 檔/${decodedFrames} frames；最長 ${decodedMaxDuration.toFixed(1)}s；長故事(>30s) ${longStoryFiles} 檔；未解釋 ${decodedNames.size - decodedFiles}。`);
console.log('格式檢查：MP3 frame 全數解析' + (probe ? '＋ffprobe' : '') + (offlineTree ? '；大小與存在性來自 Git 音檔樹（frame 未跑）' : ''));
if (process.argv.includes('--ci-baseline')) {
  const counts = {};
  for (const problem of problems) { const k = problem.split('：')[0]; counts[k] = (counts[k] ?? 0) + 1; }
  const baseline = json('tools/check-voice-baseline.json');
  let failed = false;
  for (const [k, v] of Object.entries(counts)) {
    if (v > (baseline[k] ?? 0)) { console.error(`check_voice baseline 超標：${k} ${v} > ${baseline[k] ?? 0}`); failed = true; }
  }
  console.log('check_voice baseline:', JSON.stringify(counts));
  if (failed) process.exitCode = 1;
} else if (problems.length) { for (const problem of problems) console.error(problem); process.exitCode = 1; }

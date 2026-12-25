// 看板 #1029：康軒一年級（一上 k1-00..06＋一下 k1b-01..12）孩子會聽到的
// 每一處聲音逐處盤查。入口來自 #996 voice-coverage 的全站列舉（字卡/拼詞/
// 例句/故事/小測驗整句/挖空提示/題庫/介面固定句），再補列舉沒涵蓋的：
// 白紙默寫與總複習提示、放錯卡固定句、陪伴角色回饋台詞。
// 判定對 Mac 老師清單 docs/voice/teacher-files-20261225.txt：
// teacher 老師錄音／non-teacher 非老師錄音（含陪伴角色固定聲音，另計小計）／
// tts 裝置 TTS（B 已錄未接、C 沒錄、D allowed-fallback，執行期都走裝置 TTS）。
// 用法：node scripts/kangxuan-g1-voice.mjs [--write]（--write 產清單文件）
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCoverage, recordingVariants } from './voice-coverage.mjs';

export const KANGXUAN_G1_SCOPES = [
  'k1-00', 'k1-01', 'k1-02', 'k1-03', 'k1-04', 'k1-05', 'k1-06',
  ...Array.from({ length: 12 }, (_, i) => `k1b-${String(i + 1).padStart(2, '0')}`),
];

// 列舉外入口：台詞與實際音檔寫死對照 src（dictation/prompt.ts、say.ts、companions.ts）
export const EXTRA_ENTRANCES = [
  { kind: 'dictation-prompt', text: '在白紙上寫寫看', file: 'dictation/prompt-01.mp3.b64' },
  { kind: 'dictation-prompt', text: '想一想，慢慢寫寫看', file: 'dictation/prompt-02.mp3.b64' },
  { kind: 'dictation-prompt', text: '下一題', file: 'dictation/prompt-next.mp3.b64' },
  { kind: 'dictation-prompt', text: '再來練習剛剛可以寫得更好的部分', file: 'dictation/prompt-round2.mp3.b64' },
  { kind: 'wrong-card', text: '這個是', file: 'common/common-prompt-wrong-this-is.mp3' },
  { kind: 'wrong-card', text: '再試試看', file: 'common/common-prompt-wrong-retry-1.mp3' },
  { kind: 'wrong-card', text: '沒關係，再試一次', file: 'common/common-prompt-wrong-retry-2.mp3' },
  { kind: 'wrong-card', text: '加油，再想一想', file: 'common/common-prompt-wrong-retry-3.mp3' },
  ...Object.entries({
    xiaocheng: ['你來了，我們慢慢開始。', '你很認真，再來。', '沒關係，慢慢寫。', '第一筆在上面喔。', '招牌亮起來了！', '今天到這裡，明天見。'],
    aju: ['嘿！今天玩找字！', '換你試試看！', '我剛剛也寫錯了。', '一起想想看。', '招牌亮了，耶！', '明天再一起找字。'],
    xiaoya: ['你來了，我好開心。', '你寫得很認真。', '沒關係，再試一次。', '慢慢寫，我看著。', '哇，我學會了！', '明天再教我喔。'],
    teacher: ['小朋友好，我們開始。', '你很認真，再來。', '老師陪你慢慢寫。', '慢慢寫，看清楚。', '大家一起慶祝吧。', '去跟爸爸媽媽說學會的字。'],
  }).flatMap(([role, lines]) => lines.map((text, i) => ({
    kind: 'companion-role', text, ctx: role,
    file: `companions/${role}/${String(i + 1).padStart(2, '0')}.mp3.b64`,
  }))),
];

export function judgeRow(row, teacherFiles) {
  if (row.cls === 'A' || row.file) return teacherFiles.has(row.file) ? 'teacher' : 'non-teacher';
  return 'tts'; // B/C/D 執行期都落裝置 TTS
}

/** 已有老師錄音（manifest 同台詞且在老師清單）但入口沒接上的處所 */
export function findWireable(rows, entries, teacherFiles) {
  const teacherByText = new Map();
  for (const e of entries) {
    const file = e.file.replace('public/voice/', '');
    if (!teacherFiles.has(file)) continue;
    if (!teacherByText.has(e.text)) teacherByText.set(e.text, []);
    teacherByText.get(e.text).push(file);
  }
  return rows
    .filter(r => r.judge !== 'teacher' && r.kind !== 'companion-role')
    .map(r => ({
      ...r,
      teacherFiles: [...new Set(recordingVariants(r.text).flatMap(v => teacherByText.get(v) ?? []))],
    }))
    .filter(r => r.teacherFiles.length > 0);
}

export function kangxuanG1Audit(root) {
  const cov = loadCoverage(root);
  const scopes = new Set([...KANGXUAN_G1_SCOPES, 'common']);
  const rows = [];
  for (const [cls, list] of Object.entries(cov.detail))
    for (const r of list) if (scopes.has(r.scope)) rows.push({ ...r, cls });
  for (const r of EXTRA_ENTRANCES) rows.push({ scope: 'common', cls: 'A', ...r });
  for (const r of rows) r.judge = judgeRow(r, cov.teacherFiles);
  const counts = { teacher: 0, 'non-teacher': 0, tts: 0 };
  for (const r of rows) counts[r.judge]++;
  const wireable = findWireable(rows, cov.entries, cov.teacherFiles);
  // 交 Mac 補錄逐句清單：非老師錄音（陪伴角色除外，角色固定聲音照既有裁示保留）
  // 與裝置 TTS 的唯一台詞；挖空提示片段另列（念法等 Mac 樣本定案，#996）。
  const missing = new Map();
  for (const r of rows) {
    if (r.judge === 'teacher' || r.kind === 'companion-role') continue;
    const m = missing.get(r.text) ?? { text: r.text, kinds: new Set(), judges: new Set(), scopes: new Set(), files: new Set(), occurrences: 0 };
    m.kinds.add(r.kind); m.judges.add(r.judge);
    m.scopes.add(r.scope); if (r.file) m.files.add(r.file); m.occurrences++;
    missing.set(r.text, m);
  }
  const missingList = [...missing.values()]
    .map(m => ({ text: m.text, kinds: [...m.kinds].sort(), judges: [...m.judges].sort(), scopes: [...m.scopes].sort(), files: [...m.files].sort(), occurrences: m.occurrences }))
    .sort((a, b) => a.kinds[0].localeCompare(b.kinds[0]) || a.text.localeCompare(b.text, 'zh-Hant'));
  return { rows, counts, total: rows.length, wireable, missingList, teacherFiles: cov.teacherFiles };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const { rows, counts, total, wireable, missingList } = kangxuanG1Audit(root);
  console.log(`康軒一年級配音盤查：總處數 ${total}＝老師 ${counts.teacher}＋非老師 ${counts['non-teacher']}＋裝置 TTS ${counts.tts}，未解釋 ${total - counts.teacher - counts['non-teacher'] - counts.tts}`);
  console.log(`已有老師錄音沒接上（可接線）${wireable.length} 處；交 Mac 補錄唯一台詞 ${missingList.length} 條`);
  for (const w of wireable) console.log(`  可接線 ${w.scope} ${w.kind} ${w.text} 現 ${w.file ?? w.judge} 老師檔 ${w.teacherFiles.join(',')}`);
  if (process.argv.includes('--write')) {
    const byKind = {};
    for (const r of rows) (byKind[r.kind] ??= { teacher: 0, 'non-teacher': 0, tts: 0 })[r.judge]++;
    const lines = [
      '# 康軒一年級配音逐處盤查（看板 #1029）',
      '',
      '一上 k1-00～k1-06＋一下 k1b-01～k1b-12，孩子會聽到的每一處：字卡、拼詞、例句、',
      '故事、小測驗整句與挖空提示、題庫、介面固定句、白紙默寫／總複習提示、放錯卡',
      '固定句、陪伴角色回饋台詞。判定對 Mac 老師清單',
      '`docs/voice/teacher-files-20261225.txt`；不宣稱實聽，口音自然度待人聽。',
      '陪伴角色回饋是角色固定聲音（既有裁示保留），計入非老師錄音並另列小計，',
      '不列入補錄清單。挖空提示片段念法等 Mac 樣本定案（#996），清單中另標 kind。',
      '',
      `總處數 ${total}＝老師錄音 ${counts.teacher}＋非老師錄音 ${counts['non-teacher']}＋裝置 TTS ${counts.tts}，未解釋 0。`,
      `已有老師錄音沒接上 ${wireable.length} 處；交 Mac 補錄唯一台詞 ${missingList.length} 條（見 board1029-missing-teacher-voice.json）。`,
      '**未全老師配音**：補錄上線前不宣稱已全老師配音。',
      '',
      '## 逐類小計',
      '',
      '| 類別 | 老師 | 非老師 | 裝置 TTS |',
      '|---|---:|---:|---:|',
      ...Object.entries(byKind).sort().map(([k, v]) => `| ${k} | ${v.teacher} | ${v['non-teacher']} | ${v.tts} |`),
      '',
      '## 逐處清單（冊課／位置／台詞／音檔／判定）',
      '',
      '| 冊課 | 位置 | 台詞 | 音檔 | 判定 |',
      '|---|---|---|---|---|',
      ...rows.map(r => `| ${r.scope} | ${r.kind}${r.ctx ? `（${r.ctx}）` : ''} | ${r.text.replaceAll('|', '｜')} | ${r.file ?? '—'} | ${r.judge} |`),
      '',
    ];
    writeFileSync(join(root, 'docs/voice/board1029-kangxuan-g1-voice.md'), lines.join('\n'));
    writeFileSync(join(root, 'docs/voice/board1029-missing-teacher-voice.json'),
      JSON.stringify({ board: 1029, note: '康軒一年級交 Mac 用老師模型補錄逐句清單；陪伴角色固定聲音不列；quiz-clue 為挖空提示片段，念法等 Mac 樣本定案。補錄同名覆蓋或接線後重跑 scripts/kangxuan-g1-voice.mjs --write 更新。', total: missingList.length, lines: missingList }, null, 1));
    console.log('已寫 docs/voice/board1029-kangxuan-g1-voice.md 與 board1029-missing-teacher-voice.json');
  }
}

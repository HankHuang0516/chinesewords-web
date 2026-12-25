// 看板 #1060 Dot 退回：缺音盤查對帳。
// board1060-missing-single-char-voice.csv（2,268 字：小測驗＋拼詞＋拼句聯集）
// 逐字查跨課老師字卡候選（voice index key「字，…」且檔在 Mac 老師清單），
// 分三類處置，未解釋 0：
//   可用候選待人工確認（候選讀音與缺字唯一讀音相符；仍須人工確認替用，不得直接當通過）
//   同音不同讀法待人工判（缺字多音或候選讀音不符，人工判，不直接替用）
//   需補錄（無跨課老師候選，交 Mac 老師模型補錄，只 Mac 錄）
// 用法：node scripts/board1060-missing-disposition.mjs（寫 docs/voice/board1060-missing-disposition.csv）
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const teacher = new Set(
  readFileSync(join(root, 'docs/voice/teacher-files-20261225.txt'), 'utf8')
    .split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#')),
);
const missing = readFileSync(join(root, 'docs/voice/board1060-missing-single-char-voice.csv'), 'utf8')
  .trim().split('\n').slice(1).map((line) => {
    const [char, zhuyin, total, quiz, word, sentence] = line.split(',');
    return { char, zhuyin, total: +total, quiz: +quiz, word: +word, sentence: +sentence };
  });

// 跨課候選：任一課 voice index 的字卡 key，且錄音檔在老師清單。
const candidates = new Map();
for (const scope of readdirSync(join(root, 'public/voice'))) {
  const indexPath = join(root, 'public/voice', scope, 'index.json');
  if (!existsSync(indexPath)) continue;
  const { files } = JSON.parse(readFileSync(indexPath, 'utf8'));
  for (const [key, file] of Object.entries(files ?? {})) {
    const head = key.split('，')[0];
    if ([...head].length === 1 && key.includes('，') && teacher.has(file)) {
      if (!candidates.has(head)) candidates.set(head, new Map());
      candidates.get(head).set(`${scope}|${key}|${file}`, { scope, key, file });
    }
  }
}

// 候選課的該字讀音（content chars zhuyin）。
const lessonChars = new Map();
for (const name of readdirSync(join(root, 'public/content'))) {
  if (!name.endsWith('.json')) continue;
  const data = JSON.parse(readFileSync(join(root, 'public/content', name), 'utf8'));
  if (data && data.id && Array.isArray(data.chars)) {
    lessonChars.set(data.id, new Map(data.chars.map((c) => [c.char, c.zhuyin])));
  }
}

const rows = [];
const counts = { '可用候選待人工確認': 0, '同音不同讀法待人工判': 0, '需補錄': 0 };
const occurrences = { ...counts };
for (const m of missing) {
  const cands = [...(candidates.get(m.char)?.values() ?? [])]
    .sort((a, b) => `${a.scope}|${a.key}`.localeCompare(`${b.scope}|${b.key}`))
    .map((c) => ({ ...c, reading: lessonChars.get(c.scope)?.get(m.char) ?? '' }));
  const readings = m.zhuyin.split('/');
  let disposition;
  let note;
  if (!cands.length) {
    disposition = '需補錄';
    note = '無跨課老師字卡候選，交Mac老師模型補錄（只Mac錄）';
  } else if (readings.length === 1 && cands.some((c) => c.reading === readings[0])) {
    disposition = '可用候選待人工確認';
    note = '跨課老師候選讀音相符，須人工確認能否替用，不得直接當通過';
  } else {
    disposition = '同音不同讀法待人工判';
    note = '缺字多音或候選讀音不符，須人工判讀法，不直接替用';
  }
  counts[disposition]++;
  occurrences[disposition] += m.total;
  rows.push([
    m.char, m.zhuyin, m.total, m.quiz, m.word, m.sentence, disposition,
    cands.map((c) => c.scope).join(';'),
    cands.map((c) => c.key).join(';'),
    cands.map((c) => c.file).join(';'),
    cands.map((c) => c.reading).join(';'),
    note,
  ].join(','));
}

const header = '字,注音,出現次數,小測驗,拼詞,拼句,處置,候選課scope,候選錄音key,候選檔,候選讀音,備註';
writeFileSync(join(root, 'docs/voice/board1060-missing-disposition.csv'), `${header}\n${rows.join('\n')}\n`);
const total = missing.reduce((n, m) => n + m.total, 0);
console.log(`缺音對帳 ${missing.length} 字/${total} 次＝可用候選待人工確認 ${counts['可用候選待人工確認']} 字/${occurrences['可用候選待人工確認']} 次＋同音不同讀法待人工判 ${counts['同音不同讀法待人工判']} 字/${occurrences['同音不同讀法待人工判']} 次＋需補錄 ${counts['需補錄']} 字/${occurrences['需補錄']} 次，未解釋 ${missing.length - counts['可用候選待人工確認'] - counts['同音不同讀法待人工判'] - counts['需補錄']}`);

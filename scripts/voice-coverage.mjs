// 看板 #996：全站配音入口對帳。使用者實際會點到/聽到的每一處 say() 文字，
// 逐處分類：A 已接錄音（本課或 common 索引查得到，含句尾標點變體）；
// B manifest 有錄音但索引沒接上（有錄音≠老師錄音，聲紋未確認；等 Mac 老師清單再接線）；
// C 根本沒錄（走裝置 TTS，列清單交 Mac 用老師模型補錄）；
// D #809 已知批次（allowed-fallback 的測驗整句/故事，不重複開工）。
// 另加「是不是老師聲音」：A 類入口解析到的檔，對照 Mac 聲紋清單
// docs/voice/teacher-files-20261225.txt（不在清單＝不是老師），算還有幾個不是；
// baseline 只准變少（tests/board996-voice-coverage.test.ts 鎖上限，重錄後更新清單數字下降）。
// 用法：node scripts/voice-coverage.mjs [--json]；B>0 時結束碼 1。
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { quizBankSpeech } from '../src/speech/quiz-bank-speech.ts';
import { loadVoiceManifest } from './voice-manifest.mjs';

export function recordingVariants(text) {
  const bare = text.replace(/[。！？]+$/u, '');
  return bare ? [...new Set([text, bare, `${bare}。`, `${bare}！`, `${bare}？`])] : [text];
}

export function parseQuizFragments(markdown) {
  const frag = new Map();
  for (const line of markdown.split('\n')) {
    const m = /^\| (frag-\d+\.mp3\.b64) \| (.+) \|$/.exec(line);
    if (m) frag.set(m[2], m[1]);
  }
  return frag;
}

export function parseTeacherFiles(text) {
  return new Set(text.split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#')));
}

/** A 類 rows（須帶 file）：對照老師清單算 occurrence 與 distinct 檔的老師/不是老師數 */
export function countTeacherVoice(aRows, teacherFiles) {
  const byKind = {};
  const teacherDistinct = new Set(), notDistinct = new Set();
  let occTeacher = 0, occNot = 0;
  for (const r of aRows) {
    const isTeacher = teacherFiles.has(r.file);
    const b = (byKind[r.kind] ??= { occTeacher: 0, occNot: 0, filesTeacher: new Set(), filesNot: new Set() });
    if (isTeacher) { occTeacher++; b.occTeacher++; teacherDistinct.add(r.file); b.filesTeacher.add(r.file); }
    else { occNot++; b.occNot++; notDistinct.add(r.file); b.filesNot.add(r.file); }
  }
  for (const b of Object.values(byKind)) {
    b.filesTeacher = b.filesTeacher.size;
    b.filesNot = b.filesNot.size;
  }
  return {
    occTeacher, occNot,
    filesTeacher: teacherDistinct.size, filesNot: notDistinct.size,
    byKind,
  };
}

/** rows: [{scope,kind,text,ctx}]；indexes: {scope:{text:file}}；recorded: Set<text>；fallback: Set<text> */
export function classifyEntrances(rows, indexes, recorded, fallback) {
  const resolveFile = (scope, text) => {
    for (const v of recordingVariants(text)) {
      const f = indexes[scope]?.[v] || indexes.common?.[v];
      if (f) return f;
    }
    return null;
  };
  const isRecorded = text => recordingVariants(text).some(v => recorded.has(v));
  const detail = { A: [], B: [], C: [], D: [] };
  for (const row of rows) {
    if (!row.text?.trim()) continue;
    const file = resolveFile(row.scope, row.text);
    let k;
    if (file) k = 'A';
    else if (isRecorded(row.text)) k = 'B';
    else if (fallback.has(row.text) && (row.kind === 'quiz-full' || row.kind === 'story')) k = 'D';
    else k = 'C';
    detail[k].push(file ? { ...row, file } : row);
  }
  const counts = Object.fromEntries(Object.entries(detail).map(([k, v]) => [k, v.length]));
  return { detail, counts, total: Object.values(counts).reduce((a, b) => a + b, 0) };
}

/** hasCloze(課, 文字)：這一題有沒有「老師念整句、空格換成叮」的錄音；有就只算一處，沒有才照 App 的念法拆成前後兩段（看板 #1029） */
export function enumerateEntrances(root, hasCloze = () => false) {
  const readJson = rel => JSON.parse(readFileSync(join(root, rel), 'utf8'));
  const index = readJson('public/content/index.json');
  const lessonIds = index.grades.flatMap(g => g.terms.flatMap(t => t.lessons))
    .filter(l => l.ready).map(l => l.id);
  const supplement = {};
  for (const f of ['quiz-bank-222-a.json', 'quiz-bank-222-b.json']) {
    const path = join(root, 'public/content', f);
    if (!existsSync(path)) continue;
    for (const [k, v] of Object.entries(JSON.parse(readFileSync(path, 'utf8')))) {
      (supplement[k] ??= []).push(...v);
    }
  }
  const rows = [];
  const add = (scope, kind, text, ctx = '') => { if (text?.trim()) rows.push({ scope, kind, text, ctx }); };
  for (const lid of lessonIds) {
    const les = readJson(`public/content/${lid}.json`);
    for (const c of les.chars) {
      add(lid, 'char', c.say, c.char);
      for (const w of c.words ?? []) add(lid, 'word', w.w, c.char);
      for (const s of c.sentences ?? []) add(lid, 'sentence', s.text, c.char);
    }
    for (const q of les.quizzes ?? []) {
      for (const it of q.items) {
        add(lid, 'quiz-full', it.sentence);
        const chars = it.ruby.map(r => r.c);
        const cloze = chars.map((c, i) => i === it.blank ? '□' : c).join('');
        if (hasCloze(lid, cloze)) { add(lid, 'quiz-clue', cloze, it.sentence); continue; }
        add(lid, 'quiz-clue', chars.slice(0, it.blank).join(''), it.sentence);
        add(lid, 'quiz-clue', chars.slice(it.blank + 1).join(''), it.sentence);
      }
    }
    for (const it of [...(les.quizBank ?? []), ...(supplement[lid] ?? [])]) add(lid, 'quizbank', quizBankSpeech(it));
    for (const pg of les.story.pages) add(lid, 'story', pg.text);
  }
  // 介面語音（src 固定句，scope=common）
  for (const t of ['請把手機轉直', '請爸爸媽媽長按兩秒', '長按兩秒', '謝謝您的支持',
    '先學完這一段的字喔', '先完成生字和小測驗喔', '先學完前面的字喔', '拍，拍手的拍',
    '心用完了，沒關係！再挑戰一次', '這一課完成了，你好棒！',
    '還沒寫字喔！先寫寫看，記得多少寫多少。', '沒關係，等一下我們再寫一次。',
    '測驗做完了，得到 0 顆星！', '測驗做完了，得到 1 顆星！',
    '測驗做完了，得到 2 顆星！', '測驗做完了，得到 3 顆星！']) add('common', 'interface', t);
  return { rows, lessonIds };
}

export function loadCoverage(root) {
  const { entries } = loadVoiceManifest(root);
  const frag = parseQuizFragments(readFileSync(join(root, 'docs/voice/quiz-fragments.md'), 'utf8'));
  // B 只算老師錄音（manifest）；Vivian 測驗片段（frag）Mac 定案前不接、不算 B，歸 C 待裁示。
  const recorded = new Set(entries.map(e => e.text));
  const fallback = new Set(JSON.parse(readFileSync(join(root, 'docs/voice/allowed-fallback.json'), 'utf8')).texts);
  const indexes = {};
  for (const scope of readdirSync(join(root, 'public/voice'))) {
    const path = join(root, 'public/voice', scope, 'index.json');
    if (existsSync(path)) indexes[scope] = JSON.parse(readFileSync(path, 'utf8')).files;
  }
  const { rows, lessonIds } = enumerateEntrances(root,
    (scope, text) => recordingVariants(text).some(v => indexes[scope]?.[v] || indexes.common?.[v]));
  const classified = classifyEntrances(rows, indexes, recorded, fallback);
  const teacherPath = join(root, 'docs/voice/teacher-files-20261225.txt');
  const teacherFiles = existsSync(teacherPath)
    ? parseTeacherFiles(readFileSync(teacherPath, 'utf8')) : new Set();
  const teacher = countTeacherVoice(classified.detail.A, teacherFiles);
  return { ...classified, lessonIds, entries, frag, teacherFiles, teacher };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const { detail, counts, total, lessonIds, teacherFiles, teacher } = loadCoverage(root);
  const byKind = {};
  for (const [k, rows] of Object.entries(detail)) {
    for (const r of rows) (byKind[r.kind] ??= {})[k] = ((byKind[r.kind] ?? {})[k] ?? 0) + 1;
  }
  console.log(`配音對帳：${lessonIds.length} 課，入口 ${total} 處＝A ${counts.A}＋B ${counts.B}＋C ${counts.C}＋D ${counts.D}，未解釋 ${total - counts.A - counts.B - counts.C - counts.D}`);
  for (const [kind, c] of Object.entries(byKind).sort()) console.log(`  ${kind}: ${JSON.stringify(c)}`);
  for (const k of ['B', 'C']) {
    const uniq = new Map();
    for (const r of detail[k]) if (!uniq.has(r.text)) uniq.set(r.text, r);
    console.log(`${k} 唯一文字 ${uniq.size} 條`);
    if (process.argv.includes('--list')) for (const r of uniq.values()) console.log(`${k}\t${r.scope}\t${r.kind}\t${r.text}`);
  }
  console.log(`是不是老師聲音（清單 ${teacherFiles.size} 檔）：A 入口 ${counts.A} 處，老師 ${teacher.occTeacher} 處／不是老師 ${teacher.occNot} 處；distinct 檔老師 ${teacher.filesTeacher}／不是老師 ${teacher.filesNot}（baseline 只准變少）`);
  for (const [kind, b] of Object.entries(teacher.byKind).sort()) {
    console.log(`  ${kind}: 老師 ${b.filesTeacher} 檔（${b.occTeacher} 處）／不是老師 ${b.filesNot} 檔（${b.occNot} 處）`);
  }
  if (counts.B > 0) console.log(`B 已錄未接 ${counts.B} 處：測驗挖空念法未定，不先接線（有錄音≠老師錄音）`);
}

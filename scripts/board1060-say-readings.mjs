// 看板 #1060 Dot 複審退修：say 錄音的實際讀音以錄音來源 manifest 的
// 完整注音判定，不只看例詞 ruby。例：翰林二上第04課「蝦，蝦蟆的蝦」
// 例詞蝦蟆讀ㄏㄚˊ，但錄音首尾單字標音ㄒㄧㄚ，牌面ㄏㄚˊ播這支是錯讀音。
// 全量掃每課字卡 say：課 voice index 找到音檔 → manifest 條目完整注音
// 首尾單字標音＝錄音讀音。與例詞 ruby 推定不同者列例外表
// src/speech/say-reading-exceptions.json（say 文字 → 實際讀音），
// runtime 以例外表為準；多音字例詞查不到讀音者列 null（無法確認不播）。
// 同一 say 文字全量檢查讀音唯一，例外表以 say 文字為 key 才成立。
// 用法：node scripts/board1060-say-readings.mjs --write（重產例外表）
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadVoiceManifest } from './voice-manifest.mjs';

const normSyllable = (t) => {
  const s = t.replace(/[，。！？、；：「」『』（）]/g, '');
  return s.endsWith('˙') ? `˙${s.slice(0, -1)}` : s;
};

/** manifest 完整注音判定的錄音單字讀音；首尾標音不一致回 undefined（無法確認）。 */
export function manifestSayReading(char, text, zhuyin) {
  const z = (zhuyin ?? '').split(/\s+/).map(normSyllable).filter(Boolean);
  if (!z.length || !text) return undefined;
  if (new RegExp(`^${char}，.*的${char}$`).test(text)) {
    return z[0] === z.at(-1) ? z[0] : undefined;
  }
  if (text.endsWith(`的${char}`) || text.endsWith(char)) return z.at(-1);
  return undefined;
}

/** 例詞 ruby 推定的 say 讀音（cw#632 邏輯，例外表就是修正它的差異）。 */
export function inferredSayReading(own) {
  if (!own.say) return undefined;
  for (const word of own.words ?? []) {
    if (!own.say.includes(word.w)) continue;
    const reading = word.ruby.find((r) => r.c === own.char && r.z)?.z;
    if (reading) return reading;
  }
  return own.otherReadings?.length ? undefined : own.zhuyin;
}

export function sayReadingAudit(root = '.') {
  const { entries } = loadVoiceManifest(root);
  const byFile = new Map(entries.map((e) => [e.file, e]));
  const exceptions = {};
  const conflicts = [];
  const unknown = [];
  const readingBySay = new Map();
  const rows = [];
  let total = 0;
  let agree = 0;
  // 還沒開放的課（index ready:false，如康軒四下錄音未齊）沒有 voice index，
  // say 查不到錄音不算讀音不唯一；開放（ready:true）後自動全查。
  const readyIds = new Set(JSON.parse(readFileSync(join(root, 'public/content/index.json'), 'utf8')).grades
    .flatMap((g) => g.terms.flatMap((t) => t.lessons)).filter((l) => l.ready).map((l) => l.id));
  for (const file of readdirSync(join(root, 'public/content')).sort()) {
    const lesson = JSON.parse(readFileSync(join(root, 'public/content', file), 'utf8'));
    if (!readyIds.has(lesson.id)) continue;
    let index = { files: {} };
    try {
      index = JSON.parse(readFileSync(join(root, 'public/voice', lesson.id, 'index.json'), 'utf8'));
    } catch { /* 無索引：say 查不到錄音，列無法確認 */ }
    for (const own of lesson.chars ?? []) {
      if (!own.say) continue;
      total += 1;
      const voiceFile = index.files[own.say];
      const entry = voiceFile ? byFile.get(`public/voice/${voiceFile}`) : undefined;
      const reading = entry ? manifestSayReading(own.char, entry.text, entry.zhuyin) : undefined;
      const inferred = inferredSayReading(own);
      const row = {
        lesson: lesson.id, char: own.char, say: own.say,
        inferred: inferred ?? null, reading: reading ?? null,
        manifestZhuyin: entry?.zhuyin ?? null, entryId: entry?.id ?? null,
      };
      // 無錄音的新課（reading undefined）不推翻其他課已確認的同一 say 讀音；
      // 只有兩個非空讀音不同才算不唯一。
      const prev = readingBySay.get(own.say);
      if (prev !== undefined && reading !== undefined && prev !== reading) {
        throw new Error(`同一 say 文字讀音不唯一，例外表 key 不成立：${own.say} ${prev} / ${reading}`);
      }
      if (reading !== undefined) readingBySay.set(own.say, reading);
      rows.push({ row, inferred, reading });
    }
  }
  for (const { row, inferred, reading: ownReading } of rows) {
      const reading = ownReading ?? readingBySay.get(row.say);
      if (reading !== undefined && reading === inferred) {
        agree += 1;
      } else if (reading !== undefined && inferred !== undefined) {
        conflicts.push(row);
        exceptions[row.say] = reading;
      } else {
        // 無法確認（manifest 首尾不一致／查不到）或多音字例詞查不到：
        // 不播 say，只播重試詞。
        unknown.push(row);
        if (!(row.say in exceptions)) exceptions[row.say] = null;
      }
  }
  return { total, agree, conflicts, unknown, exceptions };
}

if (process.argv[1]?.endsWith('board1060-say-readings.mjs')) {
  const audit = sayReadingAudit('.');
  console.log(
    `say 全量 ${audit.total}＝一致 ${audit.agree}＋衝突修正 ${audit.conflicts.length}` +
    `＋無法確認不播 ${audit.unknown.length}，未解釋 ${audit.total - audit.agree - audit.conflicts.length - audit.unknown.length}`,
  );
  for (const r of audit.conflicts) {
    console.log(`衝突 ${r.lesson} ${r.char}「${r.say}」ruby推定${r.inferred} → manifest首尾${r.reading}（${r.entryId} ${r.manifestZhuyin}）`);
  }
  if (process.argv.includes('--write')) {
    const sorted = Object.fromEntries(Object.entries(audit.exceptions).sort(([a], [b]) => a.localeCompare(b, 'zh-Hant')));
    writeFileSync('src/speech/say-reading-exceptions.json', `${JSON.stringify(sorted, null, 2)}\n`);
    console.log(`已寫 src/speech/say-reading-exceptions.json（${Object.keys(sorted).length} 筆）`);
  }
}

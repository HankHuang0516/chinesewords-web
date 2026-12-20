// 語音 manifest 分片（#219）：單檔超過 GitHub connector push 上限，
// 拆成 docs/voice/manifest.json、manifest-2.json、manifest-3.json、manifest-4.json 四片，
// 每片 { meta, entries }，完整 meta 只在第一片，其餘片 meta 註明分片。
// 讀取一律合併四片；缺片直接 throw，不靜默少讀。
// 增補條目另放 docs/voice/manifest-additions*.json（看板 #398 翰林3語音片）：
// alias 條目（同 id/text/file）只把 uses 併入既有條目、重用既有錄音，不重複計檔；
// alias 可能排在真條目所在檔案之前（檔名排序），先收真條目再併 alias，避免重複 ID。
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const VOICE_MANIFEST_SHARDS = [
  'docs/voice/manifest.json',
  'docs/voice/manifest-2.json',
  'docs/voice/manifest-3.json',
  'docs/voice/manifest-4.json',
];

export function voiceManifestAdditions(root = '.') {
  const dir = join(root, 'docs/voice');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(f => /^manifest-additions.*\.json$/.test(f))
    .sort()
    .map(f => `docs/voice/${f}`);
}

export function loadVoiceManifest(root = '.') {
  const entries = [];
  let meta;
  for (const [i, rel] of VOICE_MANIFEST_SHARDS.entries()) {
    const path = join(root, rel);
    if (!existsSync(path)) throw new Error(`語音 manifest 缺分片：${rel}（共 ${VOICE_MANIFEST_SHARDS.length} 片，缺片不靜默）`);
    const shard = JSON.parse(readFileSync(path, 'utf8'));
    if (!Array.isArray(shard.entries)) throw new Error(`語音 manifest 分片格式錯誤（entries 不是陣列）：${rel}`);
    if (i === 0) meta = shard.meta;
    entries.push(...shard.entries);
  }
  const byId = new Map(entries.map(e => [e.id, e]));
  const additions = voiceManifestAdditions(root)
    .flatMap(rel => JSON.parse(readFileSync(join(root, rel), 'utf8')))
    .sort((a, b) => (a.alias ? 1 : 0) - (b.alias ? 1 : 0));
  for (const e of additions) {
    const prev = byId.get(e.id);
    if (prev && prev.text === e.text && prev.file === e.file) {
      prev.uses = [...(prev.uses ?? []), ...(e.uses ?? []).filter(u => !(prev.uses ?? []).some(x => x.lesson === u.lesson && x.kind === u.kind))];
    } else if (prev) {
      throw new Error(`語音 manifest 增補條目 ID 衝突：${e.id}`);
    } else {
      const { alias, ...entry } = e;
      byId.set(entry.id, entry);
      entries.push(entry);
    }
  }
  return { meta, entries };
}

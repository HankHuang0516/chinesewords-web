// 語音 manifest 分片（#219）：單檔超過 GitHub connector push 上限，
// 拆成 docs/voice/manifest.json、manifest-2.json、manifest-3.json、manifest-4.json 四片，
// 每片 { meta, entries }，完整 meta 只在第一片，其餘片 meta 註明分片。
// 讀取一律合併四片；缺片直接 throw，不靜默少讀。
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const VOICE_MANIFEST_SHARDS = [
  'docs/voice/manifest.json',
  'docs/voice/manifest-2.json',
  'docs/voice/manifest-3.json',
  'docs/voice/manifest-4.json',
];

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
  return { meta, entries };
}

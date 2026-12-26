// 語音索引的版本號，會接在錄音網址後面（?v=…），變了手機才會重新下載。
// 一課一個版本號，只由那一課用到的錄音決定（看板 #1029）。
import { createHash } from 'node:crypto';

/** @param {{ files: Record<string, string>, warm: string[] }} data 一課的索引；hashOf 給檔名、回傳音檔內容的雜湊 */
export function voiceIndexVersion(data, hashOf) {
  const h = createHash('sha256');
  for (const [text, file] of Object.entries(data.files)) h.update(JSON.stringify([text, file, hashOf(file)]) + '\n');
  for (const file of data.warm) h.update(JSON.stringify([file, hashOf(file)]) + '\n');
  return h.digest('hex').slice(0, 12);
}

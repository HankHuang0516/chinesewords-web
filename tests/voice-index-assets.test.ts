import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { prunePublishedVoiceIndexes } from '../build/voice-index-assets';

it('發布索引不預載或播放不存在的音檔，保留跨課 MP3 和 base64 錄音', () => {
  const root = mkdtempSync(join(tmpdir(), 'voice-index-assets-'));
  try {
    const voice = join(root, 'voice');
    for (const scope of ['nani-g1-a-l01', 'nani-g1-b-l01', 'k1b-04', 'common']) {
      mkdirSync(join(voice, scope), { recursive: true });
    }
    writeFileSync(join(voice, 'k1b-04', 'shared.mp3'), 'MP3 fixture');
    writeFileSync(join(voice, 'common', 'prompt.mp3.b64'), 'SUQz');
    const create = (scope: string, missing: string) => {
      const path = join(voice, scope, 'index.json');
      writeFileSync(path, JSON.stringify({
        version: 'v1',
        files: { '小船': 'k1b-04/shared.mp3', '缺音': missing, '提示': 'common/prompt.mp3.b64' },
        warm: [missing, 'k1b-04/shared.mp3', 'common/prompt.mp3.b64'],
      }));
      return path;
    };
    const upper = create('nani-g1-a-l01', 'nani-g1-a-l01/missing.mp3');
    const lower = create('nani-g1-b-l01', 'nani-g1-b-l01/missing.mp3');
    prunePublishedVoiceIndexes(voice);
    for (const path of [upper, lower]) {
      expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({
        version: 'v1',
        files: { '小船': 'k1b-04/shared.mp3', '提示': 'common/prompt.mp3.b64' },
        warm: ['k1b-04/shared.mp3', 'common/prompt.mp3.b64'],
      });
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

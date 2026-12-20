// 看板 #592 退回修復：cw#354 合併時執行器把鴨/雨/ㄩ/ㄤ 4 支 .mp3.b64 解碼成
// .mp3 實檔，但 public/voice/bpmf/index.json 仍指向 .mp3.b64，正式 App 照索引
// 抓檔 4/4 HTTP 404（Dot 再審查 run db-20261221-033225-d1c1）。
// 修法：索引 4 筆改指向 .mp3 實檔（src/speech/say.ts 對非 .b64 路徑直接播放）。
// 本測試逐筆對帳索引與 public/voice/ 實檔，檔名接線再錯位就失敗。
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

interface VoiceIndex {
  version: string;
  files: Record<string, string>;
}

const index = JSON.parse(
  readFileSync(join(process.cwd(), 'public/voice/bpmf/index.json'), 'utf8'),
) as VoiceIndex;

describe('看板 #592 ㄅㄆㄇ語音索引接線', () => {
  it('索引每一筆都指向 public/voice/ 下存在的實檔', () => {
    const missing = Object.entries(index.files)
      .filter(([, path]) => {
        const file = join(process.cwd(), 'public/voice', path);
        // .mp3 入口可由同名 .mp3.b64 來源在合併時 assets.decode 產生
        //（看板 #644）；兩者皆不存在才是接線錯位。
        const backed =
          (existsSync(file) && statSync(file).size > 0) ||
          (path.endsWith('.mp3') &&
            existsSync(`${file}.b64`) &&
            statSync(`${file}.b64`).size > 0);
        return !backed;
      })
      .map(([text, path]) => `${text} -> ${path}`);
    expect(missing).toEqual([]);
  });

  it('鴨/雨/ㄩ/ㄤ 4 筆指向解碼後的 .mp3 實檔，不再指向 .mp3.b64', () => {
    expect(index.files['鴨子']).toBe('bpmf/bpmf-0005.mp3');
    expect(index.files['雨傘']).toBe('bpmf/bpmf-0035.mp3');
    expect(index.files['答對了！魚的ㄩ']).toBe('bpmf/bpmf-0072.mp3');
    expect(index.files['答對了！糖果的ㄤ']).toBe('bpmf/bpmf-0094.mp3');
  });
});

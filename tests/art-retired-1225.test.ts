import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { lessonArtId } from '../src/art/Art';
import { loadSharedJson } from '../scripts/shared-data.mjs';

// 不適合放進兒童教材、已經換掉的圖：用檔案內容比，改檔名放回來也擋得到。
const RETIRED = new Set([
  'd4284ffd484e52855a563d97901000ad6696a18fb720285e9e4f16f9152a9303',
  // 第二批 23 張：看板 #1005 重畫
  '32e261d7d672f8c35d13a53722154c013580ac5a0730d15273abfd6a151d43a2',
  'c65b211c9e833d06aa40a772869f58c42dcfc303dcad40a07d83607952786acc',
  '275111fdc8391dddc2c9c0ae544262b16996136a70426e0930cde9dfd2e1477c',
  'ba50f2a563c8f035473a2c76be10d83a0d47a59fefaee2b599338b6e9107f81f',
  'c474100f825b113dc9a000a1f6d1645db3e155aac0cb0c8a2adb101840867822',
  'ebfdc4e601ef342d0ced99dae2a143f799cb16610949deb731e40664dfaafdb4',
  'd7bf967920e229f87748336e0b8682ed95795912d0b6076673196157102c03d8',
  '44d12971f2702ef5cd7891d4c4c3287e0a4c59d275f648250d8d2f8e4d9c922a',
  'eb722ab8a6296640e74d2aaf6c930327cf650e01eff3f0731316bbdb9cd1e2c1',
  '5ac0e8660eef505a9f0244a8be7c9ad9e268e01aa22372e0902711b7813375f7',
  '8f8b9fa12f2e384f960afe43c89aee811efcb84c9f7f490d01043c57e70d3e94',
  'b00a61c3833e7d37bf0f5d3e0370da0ff2b73547e43281b45ac20db349045d72',
  'cb72d2f49bc3264856d1427e6484cfe09500192d227d1119683ae2d4e3f45d62',
  '40fc269257588f4ff13bc02e37ca3d2c2c60d83954a3b42c0af4a5a6b622166d',
  '3e5c1aa193660f7a87941c7860f190880d7b7d6281563ce6225174668bac7235',
  'a2a26a0fc3b121967aed0222cb05ec9a22bb96d724ddf8873d816445003ec05f',
  'ce3490ee4fdcf209f936123aa8aa7fc63fa0b7f3c4c05ce09bb833534a3d9af5',
  'a531f05cdb4aa75ce14d93d8dd63d65cb27619ec6117c2db70066c995fc53061',
  'bfcc0f7a9aaf89475f63b9222117372f681a807745756773dea72c792b064158',
  '305308de7044f6f76329d121fef4e5a77284979e4426ef2bd809fbde1c3d3184',
  '1adea33e6a54b4ed6886cd950054ae0bb50ffd584f62c3be96a1326c92051b07',
  'd7e52a1cc9d85b9ae4853e8f937237f2f94c37f52e5b819e8d772259f3848dc6',
  'bbbd2dd590ce34b4c3c2d56e5debf04bf0fbb429c095b2b2133496e1d0706a56',
  // 第三批 3 張：看板 #1005 重畫
  '05c6f6c0221fcbe14b9c1e793020a1c1a4c86aad1cee64dc0b1dcd0604011d68',
  'c70c4aed16a5d4d80496ca28c28444d5b965c59e2c72ca2b5d9c2d7795e14e56',
  '2d41b06ecf4fd6eebabc22b90896d6550c18ffe199b6980fb2c7acba61d7f038',
]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

it('已經換掉的圖不會再出現在教材圖裡', () => {
  const back = walk('public/art').filter((p) => p.endsWith('.webp')
    && RETIRED.has(createHash('sha256').update(readFileSync(p)).digest('hex')));
  expect(back).toEqual([]);
});

it('南一二上第 5 課「我有一百元」的例句和小測驗都有圖', () => {
  const lesson = JSON.parse(readFileSync('public/content/nani-g2-a-l05.json', 'utf8'));
  const arts: string[] = [];
  const visit = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(visit);
    if (!o || typeof o !== 'object') return;
    const r = o as Record<string, unknown>;
    if ((r.text === '我有一百元' || r.sentence === '我有一百元') && typeof r.art === 'string') arts.push(r.art);
    Object.values(r).forEach(visit);
  };
  visit(lesson);
  expect(arts.length).toBe(2);
  for (const art of arts) expect(existsSync(`public/art/${lessonArtId('nani-g2-a-l05', art)}.webp`)).toBe(true);
});

it('美術清單沒有還在等重畫的圖', () => {
  const manifest = loadSharedJson('docs/art/manifest.json') as
    { entries: { id: string; status?: string }[] };
  expect(manifest.entries.filter((e) => e.status).map((e) => e.id)).toEqual([]);
});

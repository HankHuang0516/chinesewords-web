import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// 夠像真圖的開頭：RIFF……WEBP。
const IMAGE = Buffer.concat([Buffer.from('RIFF'), Buffer.from([24, 0, 0, 0]), Buffer.from('WEBPVP8 '), Buffer.alloc(16)]);

function strictArt(entries: object[], picture: Buffer = IMAGE) {
  const root = mkdtempSync(join(tmpdir(), 'cw-art-check-'));
  try {
    for (const dir of ['scripts', 'src', 'docs/art', 'public/art']) {
      mkdirSync(join(root, dir), { recursive: true });
    }
    copyFileSync('scripts/check-art.mjs', join(root, 'scripts/check-art.mjs'));
    copyFileSync('scripts/shared-data.mjs', join(root, 'scripts/shared-data.mjs')); // 看板卡 1571 共用讀檔
    writeFileSync(join(root, 'src/App.tsx'), 'export const sample = true;');
    writeFileSync(join(root, 'public/art/valid.webp'), picture);
    writeFileSync(join(root, 'docs/art/manifest.json'), JSON.stringify({ total: entries.length, entries }));
    return spawnSync(process.execPath, [join(root, 'scripts/check-art.mjs')], { encoding: 'utf8' });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

it('嚴格美術檢查逐項報缺路徑、缺檔及超容量，不中途拋例外', () => {
  const r = strictArt([
    { id: 'absent-path', maxBytes: 100 },
    { id: 'blank-path', path: '  ', maxBytes: 100 },
    { id: 'missing-file', path: 'public/art/missing.webp', maxBytes: 100 },
    { id: 'too-large', path: 'public/art/valid.webp', maxBytes: 1 },
  ]);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('美術路徑無效 2/4');
  expect(r.stderr).toContain('absent-path');
  expect(r.stderr).toContain('blank-path');
  expect(r.stderr).toContain('美術缺檔 1/4');
  expect(r.stderr).toContain('public/art/missing.webp');
  expect(r.stderr).toContain('美術超容量 public/art/valid.webp > 1 bytes');
  expect(r.stderr).not.toContain('ERR_INVALID_ARG_TYPE');
});

it('嚴格美術檢查在清單有檔且容量合格時保持通過', () => {
  const r = strictArt([{ id: 'valid', path: 'public/art/valid.webp', maxBytes: 100 }]);
  expect(r.status).toBe(0);
  expect(r.stdout).toContain('check:art 通過');
});

it('圖檔內容是 base64 文字或空的就不通過（cw#652、#653：28 張故事圖打不開）', () => {
  const entry = [{ id: 'valid', path: 'public/art/valid.webp', maxBytes: 1000 }];
  const text = Buffer.concat([IMAGE, Buffer.alloc(60, 7)]).toString('base64');
  for (const broken of [text, `data:image/webp;base64,${text}`, '']) {
    const r = strictArt(entry, Buffer.from(broken));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('檔案打不開');
    expect(r.stderr).toContain('public/art/valid.webp');
  }
});

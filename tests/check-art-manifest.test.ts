import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

function strictArt(entries: object[]) {
  const root = mkdtempSync(join(tmpdir(), 'cw-art-check-'));
  try {
    for (const dir of ['scripts', 'src', 'docs/art', 'public/art']) {
      mkdirSync(join(root, dir), { recursive: true });
    }
    copyFileSync('scripts/check-art.mjs', join(root, 'scripts/check-art.mjs'));
    writeFileSync(join(root, 'src/App.tsx'), 'export const sample = true;');
    writeFileSync(join(root, 'public/art/valid.webp'), 'sample');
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

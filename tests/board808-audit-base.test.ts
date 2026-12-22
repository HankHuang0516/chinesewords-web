import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 2026-12-22：cw#428 在稽核網址後面加 ?qa=1，稽核拿它接 content/index.json 讀到網頁就當掉，主線 6 片全紅、等於沒檢查
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('看板 #808 稽核網址與執行時機', () => {
  it.each(['scripts/run-overflow-audit.mjs', 'scripts/run-overlap-audit.mjs'])('%s 給稽核的網址不帶參數', (p) => {
    expect(read(p)).toContain('`http://127.0.0.1:${port}${config.base}`');
    expect(read(p)).not.toMatch(/config\.base\}\?/);
  });

  it.each(['scripts/audit-overflow.cjs', 'scripts/audit-overlap.mjs'])('%s 收到帶參數的網址直接停，不會跑到一半才當掉', (p) => {
    const r = spawnSync(process.execPath, [p, 'http://127.0.0.1:9/app/?qa=1', '/tmp/none'], { encoding: 'utf8' });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('用法');
  });

  it('PR 改到畫面或快檢就會跑部署快檢', () => {
    const y = read('.github/workflows/test.yml');
    expect(y).toMatch(/deploy-audit:\n\s+name: [^\n]+\n\s+needs: changes\n\s+if: needs\.changes\.outputs\.audit == 'true'/);
    expect(y).toContain("AUDIT_DEPLOY_FORCE: '1'");
  });
});

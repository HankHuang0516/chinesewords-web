import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
if (process.env.AUDIT_SKIP_BUILD !== '1') {
  const build = spawnSync(npm, ['run', 'build'], { stdio: 'inherit', shell: process.platform === 'win32' });
  if (build.status !== 0) process.exit(build.status ?? 2);
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const { httpServer, config } = server;
const port = httpServer.address().port;
const output = process.env.AUDIT_OUTPUT || mkdtempSync(join(tmpdir(), 'chinesewords-overflow-'));
console.log('溢出稽核報告：' + output);
try {
  process.exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/audit-overflow.cjs',
      `http://127.0.0.1:${port}${config.base}?qa=1`, output, ...process.argv.slice(2)], { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code) => resolve(code ?? 2));
  });
} finally {
  await new Promise(resolve => httpServer.close(resolve));
}

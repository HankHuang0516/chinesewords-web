// 看板 #203：全畫面互擋稽核入口（build + preview + audit-overlap 全數）。
// 用法：npm run audit:overlap [-- <filterSubstring>] [--shots <dir>]
// 環境變數 AUDIT_OUTPUT 指定報告資料夾（預設 audit-overlap-output）。
import { spawn, spawnSync } from 'node:child_process';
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
const output = process.env.AUDIT_OUTPUT || 'audit-overlap-output';
console.log('互擋稽核報告：' + output);
try {
  process.exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [
      join('scripts', 'audit-overlap.mjs'),
      `http://127.0.0.1:${port}${config.base}?qa=1`,
      output,
      ...process.argv.slice(2),
    ], { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code) => resolve(code ?? 2));
  });
} finally {
  await new Promise(resolve => httpServer.close(resolve));
}

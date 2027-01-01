import { readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadSharedJson } from './shared-data.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const lessonId = /^(?:k1|k1b)-\d{2}$/;

export async function auditLessonArt(lesson, projectRoot = root) {
  if (!lessonId.test(lesson)) throw new Error('請指定課號，例如 k1-01');
  const { entries } = loadSharedJson('docs/art/manifest.json', projectRoot);
  const slots = entries.filter((entry) => entry.lesson === lesson && entry.path.startsWith(`public/art/${lesson}/`));
  if (!slots.length) throw new Error(`清單沒有這一課：${lesson}`);
  const rows = await Promise.all(slots.map(async ({ path, kind, art, maxBytes }) => {
    if (!/^public\/art\/(?:k1|k1b)-\d{2}\/[a-z0-9-]+\.webp$/.test(path))
      throw new Error(`清單有不支援的課程圖路徑：${path}`);
    const entry = { path, kind, art, maxBytes };
    try {
      const file = join(projectRoot, path);
      const info = await stat(file);
      if (!info.isFile()) return { ...entry, status: 'invalid' };
      const bytes = info.size;
      if (bytes > maxBytes) return { ...entry, bytes, status: 'oversize' };
      const data = await readFile(file);
      const isWebP = data.length >= 20 &&
        data.toString('ascii', 0, 4) === 'RIFF' &&
        data.readUInt32LE(4) + 8 === data.length &&
        data.toString('ascii', 8, 12) === 'WEBP' &&
        ['VP8 ', 'VP8L', 'VP8X'].includes(data.toString('ascii', 12, 16)) &&
        data.readUInt32LE(16) <= data.length - 20;
      return { ...entry, bytes, status: isWebP ? 'ready' : 'invalid' };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return { ...entry, status: 'missing' };
    }
  }));
  const counts = { ready: 0, missing: 0, oversize: 0, invalid: 0 };
  for (const row of rows) counts[row.status]++;
  return { lesson, total: rows.length, counts, rows };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [, , lesson, mode] = process.argv;
    if (process.argv.length > 4 || (mode && mode !== '--json')) {
      throw new Error('用法：node scripts/audit-lesson-art.mjs k1-01 [--json]');
    }
    const report = await auditLessonArt(lesson);
    if (mode === '--json') {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const { ready, missing, oversize, invalid } = report.counts;
      console.log(`${lesson}：已入檔 ${ready}/${report.total}、缺圖 ${missing}、超重 ${oversize}、格式異常 ${invalid}`);
      const labels = { missing: '缺圖', oversize: '超重', invalid: '格式異常' };
      for (const row of report.rows) {
        if (row.status !== 'ready') console.log(`${labels[row.status]} ${row.path}｜${row.kind}｜${row.art}`);
      }
    }
    if (report.counts.ready !== report.total) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

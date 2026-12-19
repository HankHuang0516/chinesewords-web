import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { auditLessonArt } from '../scripts/audit-lesson-art.mjs';

test('reports released, missing, oversized and malformed files for one lesson without modifying them', async () => {
  const root = await mkdtemp(join(tmpdir(), 'lesson-art-'));
  try {
    await mkdir(join(root, 'docs/art'), { recursive: true });
    await mkdir(join(root, 'public/art/k1-01'), { recursive: true });
    const makeEntry = (id: string, maxBytes = 60_000, lesson = 'k1-01', folder = lesson) => ({
      path: `public/art/${folder}/${id}.webp`, kind: '生字句子圖', art: id, maxBytes, lesson,
    });
    await writeFile(join(root, 'docs/art/manifest.json'), JSON.stringify({
      entries: [makeEntry('valid'), makeEntry('absent'), makeEntry('oversize', 1),
        makeEntry('invalid'), makeEntry('other', 1, 'k1-02'), makeEntry('background', 1, 'k1-01', 'bg')],
    }));
    // A 1x1 WebP, not a file merely renamed to .webp.
    const image = Buffer.from('UklGRjgAAABXRUJQVlA4ICwAAACQAQCdASoBAAEAAUAmJaACdLoAA5gA/uLgv+A3XxbTL/6nH/xpH/GkfQoAAA==', 'base64');
    for (const name of ['valid', 'oversize']) await writeFile(join(root, 'public/art/k1-01', name + '.webp'), image);
    await writeFile(join(root, 'public/art/k1-01/invalid.webp'), 'JPG renamed as webp');
    const report = await auditLessonArt('k1-01', root);
    expect(report.total).toBe(4);
    expect(report.counts).toEqual({ ready: 1, missing: 1, oversize: 1, invalid: 1 });
    await expect(auditLessonArt('../../', root)).rejects.toThrow('課號');
    await expect(auditLessonArt('k1-03', root)).rejects.toThrow('清單沒有這一課');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

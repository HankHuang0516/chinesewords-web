import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { lessonArtId } from '../src/art/Art';

// 不適合放進兒童教材、已經換掉的圖：用檔案內容比，改檔名放回來也擋得到。
const RETIRED = new Set(['d4284ffd484e52855a563d97901000ad6696a18fb720285e9e4f16f9152a9303']);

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

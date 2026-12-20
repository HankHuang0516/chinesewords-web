import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

type Content = { story?: { pages: { text: string; ruby: { c: string }[] }[] } };

it('所有故事頁都不以脫離前文的閉引號起頭', () => {
  const misplaced: string[] = [];
  for (const filename of readdirSync('public/content').filter(file => file.endsWith('.json')).sort()) {
    const { story } = JSON.parse(readFileSync(`public/content/${filename}`, 'utf8')) as Content;
    story?.pages.forEach(({ text, ruby }, i) => {
      if (/^\s*[」』]/u.test(text) || /^\s*[」』]/u.test(ruby.map(cell => cell.c).join(''))) {
        misplaced.push(`${filename}#${i + 1}`);
      }
    });
  }
  expect(misplaced).toEqual([]);
});

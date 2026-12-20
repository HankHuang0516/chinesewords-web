import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { storyArtId } from '../src/art/Art';

const lessonId = 'nani-g3-b-l06';
const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const lesson = readJson(`public/content/${lessonId}.json`) as {
  story: { title: string; pages: Array<{ text: string; ruby: Array<{ c: string }> }> };
};

describe('南一三下《彈簧大跳台》分頁', () => {
  it('保留五個不同頁文，每頁都有對應的注音字串和插圖檔', () => {
    const { title, pages } = lesson.story;
    expect(pages).toHaveLength(5);
    expect(new Set(pages.map(({ text }) => text.trim())).size).toBe(5);
    for (const [index, page] of pages.entries()) {
      expect(page.ruby.map(({ c }) => c).join('')).toBe(page.text);
      expect(statSync(`public/art/${storyArtId(lessonId, title, index, page.text)}.webp`).size).toBeGreaterThan(0);
    }
  });

  it('五頁各自對到不同且已隨版出貨的朗讀檔', () => {
    const { files } = readJson(`public/voice/${lessonId}/index.json`) as { files: Record<string, string> };
    const clips = lesson.story.pages.map(({ text }) => files[text.trim()]);
    expect(clips).toHaveLength(5);
    expect(new Set(clips).size).toBe(5);
    for (const clip of clips) {
      expect(clip).toEqual(expect.stringMatching(/\.mp3$/));
      expect(statSync(`public/voice/${clip}`).size).toBeGreaterThan(0);
    }
  });
});

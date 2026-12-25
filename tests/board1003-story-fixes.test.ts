import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanStoryTitle, splitRows } from '../src/story/pages';

const row = (n: number, height = 50, gap = 10) =>
  Array.from({ length: n }, (_, i) => ({ top: i * (height + gap), bottom: i * (height + gap) + height }));

describe('看板 #1003 故事頁小修', () => {
  it('標題拿掉注音大括號記號，漢字不動', () => {
    expect(cleanStoryTitle('書裡的{˙ㄉㄜ}朋友')).toBe('書裡的朋友');
    expect(cleanStoryTitle('送卡{ㄎㄚˇ}片{ㄆㄧㄢˋ}')).toBe('送卡片');
    expect(cleanStoryTitle('回到家')).toBe('回到家');
  });

  it('最後一段只剩一列時從前一段挪一列，書本不空一大塊', () => {
    // 一段最多 3 列、共 7 列：原本 3/3/1，修後 3/2/2
    expect(splitRows(row(7), 175)).toEqual([
      { top: 0, height: 170 },
      { top: 180, height: 110 },
      { top: 300, height: 110 },
    ]);
    // 前一段只有兩列就不挪，避免前一段只剩一列
    expect(splitRows(row(3), 115)).toEqual([
      { top: 0, height: 110 },
      { top: 120, height: 50 },
    ]);
    // 放得下仍只有一段
    expect(splitRows(row(3), 1000)).toHaveLength(1);
  });

  it('關於頁手機來源卡置中、確認與來源卡同寬', () => {
    const css = readFileSync('src/screens/clay-about.css', 'utf8');
    expect(css).toContain('#root .clay-about .about-links>*{width:89%!important;margin-inline:auto!important}');
    expect(css).toContain('width:calc(min(94vw,410px)*0.89)!important');
    expect(css).not.toContain('margin-inline:aut}');
  });

  it('末段太短時窗高固定用最長一段、短段置中', () => {
    const src = readFileSync('src/components/StoryText.tsx', 'utf8');
    expect(src).toContain('Math.max(...parts.map((p) => p.height))');
    expect(src).toContain('centerOffset');
  });

  it('Storybook 顯示清過的標題、圖編號仍用原標題', () => {
    const src = readFileSync('src/screens/Storybook.tsx', 'utf8');
    expect(src).toContain('cleanStoryTitle(lesson.story.title)');
    expect(src).toContain('storyArtId(lesson.id, lesson.story.title, page, pages[page].text)');
  });
});

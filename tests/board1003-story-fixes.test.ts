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

  it('最後兩段平均重新分，長故事末段不只剩一列', () => {
    // 一段最多 5 列、共 11 列：原本 5/5/1，修後 5/3/3
    expect(splitRows(row(11), 290).map((p) => p.height)).toEqual([290, 170, 170]);
    // 一段最多 3 列、共 10 列：原本 3/3/3/1，修後 3/3/2/2
    expect(splitRows(row(10), 175).map((p) => p.height)).toEqual([170, 170, 110, 110]);
    // 挪列後最後一段會超過書頁高度就不挪（列高不一的極端情況）
    const tall = [{ top: 0, bottom: 50 }, { top: 60, bottom: 110 }, { top: 120, bottom: 170 }, { top: 180, bottom: 400 }];
    expect(splitRows(tall, 175)).toEqual([{ top: 0, height: 170 }, { top: 180, height: 220 }]);
  });

  it('窗高維持本段高度，不拉高置中露出上一／下一段的列', () => {
    const src = readFileSync('src/components/StoryText.tsx', 'utf8');
    expect(src).toContain('height: shown.height + EDGE * 2');
    expect(src).not.toContain('centerOffset');
    expect(src).not.toContain('clipPath');
  });

  it('頁碼疊序高於完成區，不被蓋字（deploy-audit text-covered）', () => {
    const css = readFileSync('src/screens/r3-story.css', 'utf8');
    const pageNo = css.match(/#root \.clay-r3-story \.story-page-no \{[^}]*\}/)?.[0] ?? '';
    const finish = css.match(/#root \.clay-r3-story \.r3-story-finish \{[^}]*\}/)?.[0] ?? '';
    const z = (s: string) => Number(s.match(/z-index:\s*(\d+)/)?.[1] ?? 0);
    expect(z(pageNo)).toBeGreaterThan(z(finish));
  });

  it('Storybook 顯示清過的標題、圖編號仍用原標題', () => {
    const src = readFileSync('src/screens/Storybook.tsx', 'utf8');
    expect(src).toContain('cleanStoryTitle(lesson.story.title)');
    expect(src).toContain('storyArtId(lesson.id, lesson.story.title, page, pages[page].text)');
  });
});

// 看板 #1001：翰林三年級 24 課故事重寫檢查（清單模式，Mac 套用工具前後皆可跑）。
// 負控：塞回舊模板句到 3 課必須失敗；生字沒用到必須失敗；還原通過。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { LESSON_IDS, validateStoryList } from '../scripts/check-hanlin-g3-story.mjs';

const loadLessons = () => Object.fromEntries(LESSON_IDS.map((id: string) => [
  id, JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8')),
]));
const loadStories = () => JSON.parse(
  readFileSync('data/expansion/board1001-hanlin-g3-stories.json', 'utf8')).lessons;

describe('board1001 hanlin-g3 story', () => {
  it('24 課新故事清單：生字全用、標題配課名、同一句 >=3 課 0', () => {
    expect(validateStoryList(loadLessons(), loadStories())).toEqual([]);
  });

  it('負控：舊模板句塞回 3 課會失敗，還原通過', () => {
    const stories = loadStories();
    const template = '老師說，今天要讀的故事和「時間是什麼」有關。';
    for (const id of LESSON_IDS.slice(0, 3)) stories[id].pages[0].text = template;
    const errors = validateStoryList(loadLessons(), stories);
    expect(errors.some((e: string) => e.includes('同一句出現在 3 課'))).toBe(true);
    expect(validateStoryList(loadLessons(), loadStories())).toEqual([]);
  });

  it('負控：生字沒用到會失敗', () => {
    const stories = loadStories();
    stories['hanlin-g3-a-l02'].pages[2].text = '媽媽笑了。';
    const errors = validateStoryList(loadLessons(), stories);
    expect(errors.some((e: string) => e.includes('生字'))).toBe(true);
  });
});

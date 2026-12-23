import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { quizUnlocked } from '../src/screens/LessonMap';
import { emptyProgress, markLearned } from '../src/progress/progress';
import type { Lesson } from '../src/data/types';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const lesson = { id: 'bpmf-08', groups: [['ㄛ', 'ㄞ', 'ㄡ', 'ㄑ']] } as unknown as Lesson;

// 看板 #142 / Dot #39：地圖鎖住的小測驗/圖卡，直開同一站也要同一條件擋下。
describe('看板 #142 小測驗/圖卡入口 guard', () => {
  it('未學完本組符號：quizUnlocked 為 false（兩種站共用條件）', () => {
    expect(quizUnlocked(lesson, emptyProgress(), 0)).toBe(false);
    const partial = markLearned(emptyProgress(), 'bpmf-08', 'ㄛ');
    expect(quizUnlocked(lesson, partial, 0)).toBe(false);
  });

  it('學完本組符號：quizUnlocked 為 true，合法作答', () => {
    let p = emptyProgress();
    for (const c of ['ㄛ', 'ㄞ', 'ㄡ', 'ㄑ']) p = markLearned(p, 'bpmf-08', c);
    expect(quizUnlocked(lesson, p, 0)).toBe(true);
  });

  it('App 直開 quiz/picquiz 未達條件顯示 locked 畫面且可回地圖，不渲染作答', () => {
    const app = read('../src/App.tsx');
    expect(app).toContain("route.name === 'quiz' && !quizUnlocked(lesson, progress, route.quizIndex)");
    expect(app).toContain("route.name === 'picquiz' && !quizUnlocked(lesson, progress, route.groupIndex)");
    expect(app).toContain('data-testid="locked-quiz"');
    expect(app).toContain('data-testid="locked-picquiz"');
  });

  it('Dot #40 窄畫面插圖與符號提示同列、下一步至少 56px', () => {
    const css = read('../src/screens/picture-quiz.css');
    expect(css).toContain('.flow-stroke .bpmf-side .bpmf-rep {\n    flex-direction: row;');
    // #910：說明字要留出右邊「N 畫」標籤的位置，不能被蓋住
    expect(css).toContain('padding-right: 60px;');
    expect(css).toContain('.flow-stroke.clay-stroke:has(.bpmf-rep) .flow-footer .next-btn { height: 56px; min-height: 56px;');
  });
});

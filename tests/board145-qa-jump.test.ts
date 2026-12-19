import { describe, expect, it } from 'vitest';
import { qaJumpLessons } from '../src/components/QaJumpMenu';
import type { Lesson, LessonIndex } from '../src/data/types';
import { emptyProgress, recordQuiz } from '../src/progress/progress';
import { quizUnlocked, storyUnlocked } from '../src/screens/LessonMap';
import { isLessonSupportLocked } from '../src/support/lesson-access';

// 看板 #145（Hank #122）：qa=1 跳關選單直達任一課／站點。
// 40 顆星福利社鎖照常（Hank #124），QA 不公開繞過。
const lesson = {
  id: 'k1-06',
  groups: [['拍', '手'], ['左']],
  chars: [{ char: '拍' }, { char: '手' }, { char: '左' }],
  quizzes: [
    { afterChars: ['拍', '手'], items: [] },
    { afterChars: ['左'], items: [] },
  ],
} as unknown as Lesson;

describe('QA 站點直達（#145）', () => {
  it('QA 模式未學任何字，小測驗與故事都可直達', () => {
    const p = emptyProgress();
    expect(quizUnlocked(lesson, p, 0, true)).toBe(true);
    expect(quizUnlocked(lesson, p, 1, true)).toBe(true);
    expect(storyUnlocked(lesson, p, true)).toBe(true);
  });

  it('正式模式照進度鎖，不解鎖', () => {
    const p = emptyProgress();
    expect(quizUnlocked(lesson, p, 0, false)).toBe(false);
    expect(storyUnlocked(lesson, p, false)).toBe(false);
  });

  it('QA 模式不存在的測驗編號仍擋下', () => {
    const p = emptyProgress();
    expect(quizUnlocked(lesson, p, 99, true)).toBe(false);
    expect(quizUnlocked(lesson, p, -1, true)).toBe(false);
  });
});

describe('QA 跳關選單課次清單（#145）', () => {
  const index = {
    versions: [],
    grades: [
      {
        grade: 1,
        open: true,
        lessonCount: 3,
        charCount: 0,
        terms: [
          {
            term: '上',
            lessons: [
              { id: 'k1-04', term: '上', lesson: 4, title: '四', chars: '', ready: true, file: 'k1-04.json' },
              { id: 'k1-06', term: '上', lesson: 6, title: '六', chars: '', ready: true, file: 'k1-06.json' },
              { id: 'k1-07', term: '上', lesson: 7, title: '七', chars: '', ready: false, file: 'k1-07.json' },
            ],
          },
          {
            term: '下',
            lessons: [
              { id: 'k1b-12', term: '下', lesson: 12, title: '十二', chars: '', ready: true, file: 'k1b-12.json' },
            ],
          },
        ],
      },
      {
        grade: 2,
        open: false,
        lessonCount: 1,
        charCount: 0,
        terms: [
          {
            term: '上',
            lessons: [
              { id: 'k2-01', term: '上', lesson: 1, title: '一', chars: '', ready: true, file: 'k2-01.json' },
            ],
          },
        ],
      },
    ],
  } as unknown as LessonIndex;

  it('列全部 ready 課次（含最後一課），不列未 ready／未開放年級', () => {
    expect(qaJumpLessons(index).map((l) => l.id)).toEqual(['k1-04', 'k1-06', 'k1b-12']);
  });

  it('index 未載入回空清單不報錯', () => {
    expect(qaJumpLessons(null)).toEqual([]);
  });
});

describe('福利社鎖不因 QA 跳關繞過（#145／Hank #124）', () => {
  it('滿 40 星未學的新課仍鎖（跳關選單只標示、不解鎖）', () => {
    let p = emptyProgress();
    // 14 個測驗各 3 星 = 42 星，超過 40 星門檻。
    for (let i = 0; i < 14; i++) p = recordQuiz(p, `k1-0${i % 7}`, Math.floor(i / 7), 3, []);
    expect(isLessonSupportLocked(p, 'k1b-12')).toBe(true);
  });
});

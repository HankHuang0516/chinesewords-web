import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import type { Lesson } from '../data/types';
import { loadLesson } from '../data/load';
import { shownQuizMistakes } from '../progress/quiz-mistakes';
import { Parent } from './Parent';

/** 家長頁外層：把存檔裡的錯題對回正確的題目再交給家長頁顯示（看板 #963），存檔本身不改。 */
export function ParentRecords({ progress, ...rest }: ComponentProps<typeof Parent>) {
  const [lessons, setLessons] = useState<Record<string, Lesson | null>>({});
  const ids = [...new Set(progress.quizMistakes.map((m) => m.lessonId))].join(' ');
  useEffect(() => {
    let alive = true;
    for (const id of ids.split(' ').filter(Boolean)) {
      const done = (lesson: Lesson | null) => { if (alive) setLessons((current) => ({ ...current, [id]: lesson })); };
      loadLesson(id).then(done, () => done(null));
    }
    return () => { alive = false; };
  }, [ids]);
  const shown = useMemo(
    () => ({ ...progress, quizMistakes: shownQuizMistakes(progress.quizMistakes, lessons) }),
    [progress, lessons],
  );
  return <Parent {...rest} progress={shown} />;
}

import type { Lesson } from '../data/types';
import { isLearned, quizStarsOf, type Progress } from '../progress/progress';
import { Art, ArtStars } from '../art/Art';

type Station =
  | { kind: 'char'; char: string }
  | { kind: 'quiz'; label: string; quizIndex: number }
  | { kind: 'story'; label: string };

export function buildStations(lesson: Lesson): Station[] {
  const stations: Station[] = [];
  lesson.groups.forEach((group, gi) => {
    group.forEach((char) => stations.push({ kind: 'char', char }));
    stations.push({ kind: 'quiz', label: '小測驗', quizIndex: gi });
  });
  stations.push({ kind: 'story', label: '故事書' });
  return stations;
}

/** 這一段的字都學完，測驗才解開。 */
export function quizUnlocked(lesson: Lesson, progress: Progress, quizIndex: number): boolean {
  const group = lesson.groups[quizIndex] ?? [];
  return group.length > 0 && group.every((c) => isLearned(progress, lesson.id, c));
}

/** 全部的字和測驗都完成，故事書才解開。 */
export function storyUnlocked(lesson: Lesson, progress: Progress): boolean {
  const allChars = lesson.chars.every((c) => isLearned(progress, lesson.id, c.char));
  const allQuizzes = lesson.quizzes.every(
    (_, qi) => quizStarsOf(progress, lesson.id, qi) > 0,
  );
  return allChars && allQuizzes;
}

export function LessonMap({
  lesson,
  progress,
  onBack,
  onOpenChar,
  onOpenQuiz,
  onOpenStory,
}: {
  lesson: Lesson;
  progress: Progress;
  onBack: () => void;
  onOpenChar: (char: string) => void;
  onOpenQuiz: (quizIndex: number) => void;
  onOpenStory: () => void;
}) {
  const stations = buildStations(lesson);
  const firstUnlearned = lesson.chars.find((c) => !isLearned(progress, lesson.id, c.char))?.char;
  const offsets = [0, 90, 130, 90, 0, -90, -130, -90];
  // 彎彎的小路：SVG 虛線經過每一站中心（站高 96、間距 20、上 padding 18）
  const rowH = 116;
  const pathH = 18 + stations.length * rowH;
  const pts = stations.map((_, i) => ({ x: offsets[i % offsets.length], y: 18 + 48 + i * rowH }));
  const pathD = pts
    .map((pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = pts[i - 1];
      const midY = (prev.y + pt.y) / 2;
      return `C ${prev.x} ${midY}, ${pt.x} ${midY}, ${pt.x} ${pt.y}`;
    })
    .join(' ');

  return (
    <main className="screen map-screen">
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回首頁" onClick={onBack}>
          <Art id="ui/arrow-left" alt="左箭頭" decorative />
        </button>
        <h1 className="map-title">
          {lesson.lesson === 0 ? '首課' : `第 ${lesson.lesson} 課`}〈{lesson.title}〉
        </h1>
        <span className="topbar-spacer" />
      </header>
      <div className="map-path">
        <svg
          className="map-route"
          viewBox={`-260 0 520 ${pathH}`}
          width="520"
          height={pathH}
          aria-hidden
        >
          <path d={pathD} fill="none" stroke="rgba(255,255,255,0.95)" strokeWidth="7" strokeDasharray="2 16" strokeLinecap="round" />
        </svg>
        {stations.map((st, i) => {
          const style = {
            '--off': offsets[i % offsets.length],
          } as React.CSSProperties;
          if (st.kind !== 'char') {
            const isQuiz = st.kind === 'quiz';
            const unlocked = isQuiz
              ? quizUnlocked(lesson, progress, st.quizIndex)
              : storyUnlocked(lesson, progress);
            const stars = isQuiz ? quizStarsOf(progress, lesson.id, st.quizIndex) : 0;
            const done = isQuiz ? stars > 0 : Boolean(progress.storyRead[lesson.id]);
            const state = done ? 'done' : unlocked ? 'unlocked' : 'locked';
            return (
              <div key={i} className="station-wrap" style={style}>
                <button
                  type="button"
                  className={`station station-special station-${state}`}
                  data-testid={isQuiz ? 'quiz-station' : 'story-station'}
                  data-quiz-index={isQuiz ? st.quizIndex : undefined}
                  data-state={state}
                  disabled={!unlocked}
                  aria-label={
                    unlocked
                      ? done
                        ? `${st.label}，完成了，可以再玩`
                        : st.label
                      : `${st.label}（還沒解鎖）`
                  }
                  onClick={() => (isQuiz ? onOpenQuiz(st.quizIndex) : onOpenStory())}
                >
                  <span className="station-icon">{isQuiz ? <Art id="ui/balloon" alt="氣球" decorative /> : <Art id="ui/book" alt="故事書" decorative />}</span>
                  <span className="station-label">
                    {st.label}
                    {!unlocked && <> <Art id="ui/lock" alt="鎖頭" decorative /></>}
                  </span>
                  {isQuiz && stars > 0 && (
                    <span className="station-quiz-stars" aria-hidden>
                      <ArtStars count={stars} />
                    </span>
                  )}
                </button>
              </div>
            );
          }
          const learned = isLearned(progress, lesson.id, st.char);
          const current = st.char === firstUnlearned;
          const state = learned ? 'learned' : current ? 'current' : 'locked';
          return (
            <div key={i} className="station-wrap" style={style}>
              <button
                type="button"
                className={`station station-${state}`}
                data-testid="station"
                data-char={st.char}
                data-state={state}
                disabled={state === 'locked'}
                aria-label={
                  learned ? `${st.char}，學過了` : current ? `${st.char}，現在學這個` : `${st.char}，還沒解鎖`
                }
                onClick={() => onOpenChar(st.char)}
              >
                <span className="station-char">{st.char}</span>
                {learned && (
                  <span className="station-star" aria-hidden>
                    <Art id="ui/star" alt="金色星星" decorative />
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </main>
  );
}

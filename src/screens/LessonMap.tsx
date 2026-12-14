import type { Lesson } from '../data/types';
import { isLearned, type Progress } from '../progress/progress';

type Station =
  | { kind: 'char'; char: string }
  | { kind: 'quiz'; label: string }
  | { kind: 'story'; label: string };

export function buildStations(lesson: Lesson): Station[] {
  const stations: Station[] = [];
  lesson.groups.forEach((group) => {
    group.forEach((char) => stations.push({ kind: 'char', char }));
    stations.push({ kind: 'quiz', label: '小測驗' });
  });
  stations.push({ kind: 'story', label: '故事書' });
  return stations;
}

export function LessonMap({
  lesson,
  progress,
  onBack,
  onOpenChar,
}: {
  lesson: Lesson;
  progress: Progress;
  onBack: () => void;
  onOpenChar: (char: string) => void;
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
          ⬅️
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
          const style = { transform: `translateX(${offsets[i % offsets.length]}px)` };
          if (st.kind !== 'char') {
            return (
              <div key={i} className="station-wrap" style={style}>
                <button
                  type="button"
                  className="station station-locked station-special"
                  data-testid={st.kind === 'quiz' ? 'quiz-station' : 'story-station'}
                  data-state="locked"
                  disabled
                  aria-label={`${st.label}（還沒解鎖）`}
                >
                  <span className="station-icon">{st.kind === 'quiz' ? '🎈' : '📖'}</span>
                  <span className="station-label">{st.label} 🔒</span>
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
                    ⭐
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

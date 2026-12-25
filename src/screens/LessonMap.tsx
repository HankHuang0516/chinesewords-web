import type { CSSProperties } from 'react';
import { isClayLesson } from '../appInfo';
import './clay-stages.css';
import type { Lesson } from '../data/types';
import { PICTURE_QUIZ_FIRST_INDEX } from '../data/picture-quiz';
import { isLearned, quizStarsOf, type Progress } from '../progress/progress';
import { Art, ArtStars } from '../art/Art';
import { CompanionBubble, useCompanionLine } from '../components/CompanionBubble';
import { abilityAction } from '../components/YuanyuanFigure';
import { storyStageFor } from '../companions/story';
import { storyLineForAbility } from '../companions/lines';

type Station =
  | { kind: 'char'; char: string }
  | { kind: 'quiz'; label: string; quizIndex: number }
  | { kind: 'picquiz'; label: string; groupIndex: number }
  | { kind: 'story'; label: string };

export function buildStations(lesson: Lesson): Station[] {
  const stations: Station[] = [];
  lesson.groups.forEach((group, gi) => {
    group.forEach((char) => stations.push({ kind: 'char', char }));
    stations.push({ kind: 'quiz', label: '小測驗', quizIndex: gi });
    // 注音課每組後插一關圖卡複習（看板 #53）
    if (lesson.id?.startsWith('bpmf'))
      stations.push({ kind: 'picquiz', label: '圖卡複習', groupIndex: gi });
  });
  if (lesson.story?.pages?.length) stations.push({ kind: 'story', label: '故事書' });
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

type Point = readonly [number, number];

// Sample the approved background's clay trail. Length is measured in the
// target aspect ratio, so a taller phone path does not cluster the nodes.
const tabletTrail = [[10,42],[17,44],[25,45],[33,48],[43,47],[53,44],[65,44],[75,46],[81,50],[85,54],[85,60],[81,65],[74,69],[65,71],[55,69],[46,66],[38,67],[33,70],[28,76],[20,80]] as const;
const phoneTrail = [[10,50.6],[18,50.4],[29,51.4],[42,52.6],[56,52.8],[68,51.4],[80,52.4],[89,55],[94,59],[89,62],[78,64.4],[65,65.8],[53,65.9],[40,64.8],[28,64.5],[17,65.1],[10,67],[6,70],[8,73],[17,75.8],[30,77.5],[42,79.6],[55,81.6],[69,82.4],[78,84],[84,87]] as const;

/** 站不能放的區域（畫面百分比）：右下角的大播放鈕、左下角的吉祥物。 */
export const tabletBlocked = (p: Point): boolean => (p[0] > 68 && p[1] > 58) || (p[0] < 26 && p[1] > 66);
export const phoneBlocked = (p: Point): boolean => (p[0] > 60 && p[1] > 78) || (p[0] < 42 && p[1] > 69);

export function distributeTrail(points: readonly Point[], count: number, aspect: number, blocked?: (p: Point) => boolean): Point[] {
  if (count < 1 || !points.length) return [];
  const lengths = [0];
  for (let i=1; i<points.length; i++) {
    // 兩端有一端在禁區的路段不算長度，站就不會落在上面。
    const skip = blocked ? blocked(points[i]) || blocked(points[i-1]) : false;
    lengths.push(lengths[i-1] + (skip ? 0 : Math.hypot((points[i][0]-points[i-1][0])*aspect, points[i][1]-points[i-1][1])));
  }
  return Array.from({length:count}, (_, i) => {
    if (i === 0 || lengths.length < 2) return points[0];
    const total = lengths[lengths.length-1];
    const at = Math.min(total, total * i / (count-1));
    const seg = lengths.findIndex((length, j) => j > 0 && length >= at);
    if (seg < 1) return points[points.length-1];
    const [x,y] = points[seg-1];
    const [nx,ny] = points[seg];
    const ratio = lengths[seg] === lengths[seg-1] ? 0 : (at-lengths[seg-1])/(lengths[seg]-lengths[seg-1]);
    return [x+(nx-x)*ratio,y+(ny-y)*ratio];
  });
}

// 路線依實際站點座標畫（桌機 desktopPoints／手機 mobilePoints），
// 背景已改非道路場景，畫面上只剩這一條實際路線（看板 #140 / Dot issue #41）。
function trailLine(points: Point[]) {
  return points.map(([x, y], i) => {
    if (!i) return `M ${x} ${y}`;
    const [px, py] = points[i - 1];
    if (Math.abs(x - px) < 1) {
      const turn = x < 50 ? x - 6 : x + 6;
      return `C ${turn} ${py + (y - py) * .24}, ${turn} ${y - (y - py) * .24}, ${x} ${y}`;
    }
    const dx = (x - px) / 2;
    return `C ${px + dx} ${py}, ${x - dx} ${y}, ${x} ${y}`;
  }).join(' ');
}

export function LessonMap({
  lesson,
  progress,
  onBack,
  onOpenChar,
  onOpenQuiz,
  onOpenPicQuiz,
  onOpenStory,
  onNextLesson,
}: {
  lesson: Lesson;
  progress: Progress;
  onBack: () => void;
  onOpenChar: (char: string) => void;
  onOpenQuiz: (quizIndex: number) => void;
  onOpenPicQuiz: (groupIndex: number) => void;
  onOpenStory: () => void;
  onNextLesson?: (() => void) | null;
}) {
  const stations = buildStations(lesson);
  const firstUnlearned = lesson.chars.find((c) => !isLearned(progress, lesson.id, c.char))?.char;
  const clay = isClayLesson(lesson.id);
  const desktopPoints = clay ? distributeTrail(tabletTrail, stations.length, 1024/768, tabletBlocked) : [];
  const mobilePoints = clay ? distributeTrail(phoneTrail, stations.length, 390/844, phoneBlocked) : [];
  // Use one actual station for both visibility and navigation. A lesson
  // without a story can satisfy storyUnlocked after the ordinary quiz,
  // even when there is no station left to continue to.
  const next = stations.find((st) => st.kind === 'char'
    ? st.char === firstUnlearned
    : st.kind === 'quiz'
      ? quizUnlocked(lesson, progress, st.quizIndex) && quizStarsOf(progress, lesson.id, st.quizIndex) === 0
      : st.kind === 'picquiz'
        ? quizUnlocked(lesson, progress, st.groupIndex) && quizStarsOf(progress, lesson.id, PICTURE_QUIZ_FIRST_INDEX + st.groupIndex) === 0
        : storyUnlocked(lesson, progress));
  const resume = () => {
    if (next?.kind === 'char') onOpenChar(next.char);
    if (next?.kind === 'quiz') onOpenQuiz(next.quizIndex);
    if (next?.kind === 'picquiz') onOpenPicQuiz(next.groupIndex);
    if (next?.kind === 'story') onOpenStory();
  };
  const canContinue = next !== undefined;
  const earned = stations.reduce((sum, station) => {
    if (station.kind === 'quiz') return sum + quizStarsOf(progress, lesson.id, station.quizIndex);
    if (station.kind === 'picquiz') {
      return sum + quizStarsOf(progress, lesson.id, PICTURE_QUIZ_FIRST_INDEX + station.groupIndex);
    }
    return sum;
  }, 0);
  // 這一關最多幾顆：小測驗和圖卡複習一站 3 顆
  const maxStars = 3 * stations.filter((st) => st.kind === 'quiz' || st.kind === 'picquiz').length;
  const stage = storyStageFor(lesson.lesson - 1);
  const lessonLearned = lesson.chars.every((c) => isLearned(progress, lesson.id, c.char));
  const promptLine = useCompanionLine('prompt');
  const mapLine = lessonLearned ? storyLineForAbility(stage.ability) : promptLine;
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
    <main className={`screen map-screen${clay ? ' clay-lesson-map' : ''}`}>
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回首頁" onClick={onBack}>
          <Art id={clay ? "ui/stage-skins/back" : "ui/arrow-left"} alt="左箭頭" decorative />
        </button>
        <h1 className="map-title" data-long={lesson.title.length > 5 ? 'true' : undefined}>
          {`第 ${lesson.lesson} 關`}〈{lesson.title}〉
        </h1>
        {clay ? <div className="clay-map-stars" role="img" aria-label={`本課已得 ${earned} 顆星`}>
          <ArtStars count={Math.min(earned, maxStars)} empty={Math.max(0, maxStars - earned)} />
        </div> : <span className="topbar-spacer" />}
      </header>
      <section className="story-progress" data-testid="map-story" aria-label="這一組的故事">
        <p>{lessonLearned ? stage.segment : stage.upcomingSegment}</p>
        <p>{lessonLearned ? `這一組學會了，圓圓多了一個本領：${stage.ability}` : `學會這一組，圓圓多一個本領：${stage.ability}`}</p>
      </section>
      <CompanionBubble line={mapLine} testId="map-prompt"
        action={lessonLearned ? abilityAction(stage.ability) : undefined} />
      {clay && <>
        <Art id="ui/stage-skins/map-kids-full" className="clay-map-kids" decorative />
        <Art id="ui/stage-skins/map-mascot" className="clay-map-mascot" decorative />
        {(canContinue || onNextLesson) && <button className="clay-map-next" type="button" aria-label={canContinue ? '繼續這一課' : '下一關'} onClick={canContinue ? resume : onNextLesson!}>
          <Art id="ui/stage-skins/map-next" decorative />
        </button>}
      </>}
      <div className="map-path">
        {clay ? (
          <svg className="dense-map-trail" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            {(['tablet', 'phone'] as const).map(variant => {
              const d = trailLine(variant === 'tablet' ? desktopPoints : mobilePoints);
              return <g key={variant} className={`dense-map-trail-${variant}`}>
                <path d={d} className="dense-map-trail-edge" vectorEffect="non-scaling-stroke" />
                <path d={d} className="dense-map-trail-clay" vectorEffect="non-scaling-stroke" />
                <path d={d} className="dense-map-trail-highlight" vectorEffect="non-scaling-stroke" />
              </g>;
            })}
          </svg>
        ) : (
          <svg
            className="map-route"
            viewBox={`-260 0 520 ${pathH}`}
            width="520"
            height={pathH}
            aria-hidden
          >
            <path d={pathD} fill="none" stroke="rgba(255,255,255,0.95)" strokeWidth="7" strokeDasharray="2 16" strokeLinecap="round" />
          </svg>
        )}
        {stations.map((st, i) => {
          const style = {
            '--off': offsets[i % offsets.length],
            ...(clay ? {'--map-x': `${desktopPoints[i][0]}%`, '--map-y': `${desktopPoints[i][1]}%`, '--map-mx': `${mobilePoints[i][0]}%`, '--map-my': `${mobilePoints[i][1]}%`} : {}),
          } as CSSProperties;
          if (st.kind !== 'char') {
            const isQuiz = st.kind === 'quiz';
            const isPic = st.kind === 'picquiz';
            const unlocked = isQuiz
              ? quizUnlocked(lesson, progress, st.quizIndex)
              : isPic
                ? quizUnlocked(lesson, progress, st.groupIndex)
                : storyUnlocked(lesson, progress);
            const stars = isQuiz ? quizStarsOf(progress, lesson.id, st.quizIndex)
              : isPic ? quizStarsOf(progress, lesson.id, 10 + st.groupIndex) : 0;
            const done = isQuiz || isPic ? stars > 0 : Boolean(progress.storyRead[lesson.id]);
            const state = done ? 'done' : unlocked ? 'unlocked' : 'locked';
            return (
              <div key={i} className="station-wrap" style={style}>
                <button
                  type="button"
                  className={`station station-special station-${state}`}
                  data-testid={isQuiz ? 'quiz-station' : isPic ? 'picquiz-station' : 'story-station'}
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
                  onClick={() => (isQuiz ? onOpenQuiz(st.quizIndex) : isPic ? onOpenPicQuiz(st.groupIndex) : onOpenStory())}
                >
                  <span className="station-icon">{clay ? <Art id={`ui/stage-skins/map-${state === 'unlocked' ? 'current' : state}`} decorative /> : isQuiz ? <Art id="ui/balloon" alt="氣球" decorative /> : <Art id="ui/book" alt="故事書" decorative />}</span>
                  <span className="station-label">
                    {st.label}
                    {!unlocked && !clay && <> <Art id="ui/lock" alt="鎖頭" decorative /></>}
                  </span>
                  {(isQuiz || isPic) && stars > 0 && (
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
          // 圖卡複習沒過不能往下走（審查修4）：上一組圖卡站未完成，本組符號鎖住
          const gi = lesson.groups.findIndex((g) => g.includes(st.char));
          const gated = lesson.id.startsWith('bpmf') && gi > 0 &&
            quizStarsOf(progress, lesson.id, 10 + gi - 1) === 0;
          const state = learned ? 'learned' : current && !gated ? 'current' : 'locked';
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
                {clay && <Art id={`ui/stage-skins/map-${learned ? 'done' : state}`} className="clay-station-art" decorative />}
                <span className="station-char">{st.char}</span>
                {learned && !clay && (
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

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './clay-stages.css';
import './r3-map.css';
import type { Lesson } from '../data/types';
import { isLearned, lessonQuizStarTotal, quizStarsOf, type Progress } from '../progress/progress';
import { say } from '../speech/say';
import { Art, ArtStars } from '../art/Art';
import { CompanionStage } from '../components/CompanionStage';
import { isQaMode } from '../support/qa-mode';

export type Station =
  | { kind: 'char'; char: string }
  | { kind: 'quiz'; label: string; quizIndex: number }
  | { kind: 'quizBank'; label: string }
  | { kind: 'story'; label: string };

export function buildStations(lesson: Lesson): Station[] {
  const stations: Station[] = [];
  lesson.groups.forEach((group, gi) => {
    group.forEach((char) => stations.push({ kind: 'char', char }));
    stations.push({ kind: 'quiz', label: '小測驗', quizIndex: gi });
  });
  // 看板 #637：有 quizBank 的課加題庫挑戰站點，全部題目可達。
  if (lesson.quizBank?.length) stations.push({ kind: 'quizBank', label: '題庫挑戰' });
  stations.push({ kind: 'story', label: '故事書' });
  return stations;
}

/** 看板 #982：測驗／題庫完成後的「下一關」＝地圖站點順序的下一站；沒有下一站回 undefined。 */
export function nextStationAfter(
  lesson: Lesson,
  from: { kind: 'quiz'; quizIndex: number } | { kind: 'quizBank' },
): Station | undefined {
  const stations = buildStations(lesson);
  const at = stations.findIndex((st) =>
    from.kind === 'quiz' ? st.kind === 'quiz' && st.quizIndex === from.quizIndex : st.kind === 'quizBank',
  );
  return at < 0 ? undefined : stations[at + 1];
}

/** 這一段的字都學完，測驗才解開。 */
export function quizUnlocked(
  lesson: Lesson,
  progress: Progress,
  quizIndex: number,
  qa: boolean = isQaMode(),
): boolean {
  if (!Number.isInteger(quizIndex) || !lesson.quizzes[quizIndex]) return false;
  // 看板 #145：QA 模式（?qa=1）站點可直達，不必逐站解鎖；正式模式不變。
  if (qa) return true;
  const group = lesson.groups[quizIndex] ?? [];
  return group.length > 0 && group.every((c) => isLearned(progress, lesson.id, c));
}

/** 全部的字和測驗都完成，故事書才解開。 */
export function storyUnlocked(
  lesson: Lesson,
  progress: Progress,
  qa: boolean = isQaMode(),
): boolean {
  // 看板 #145：QA 模式故事站點可直達；正式模式不變。
  if (qa) return true;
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

// Extra-long lessons use a continuous stroll through the scene. Alternating
// arcs leave room for labels and preserve the order while the page scrolls.
function longTrail(count: number, sweep: readonly Point[]): Point[] {
  const rows = Math.ceil(count / sweep.length);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / sweep.length);
    const [x, offset] = sweep[i % sweep.length];
    return [row % 2 ? 100 - x : x, (row + offset) * 100 / rows];
  });
}

const phoneSweep = [[14, .34], [36, .12], [63, .19], [86, .42]] as const;
const tabletSweep = [[10, .24], [30, .12], [51, .13], [72, .22], [90, .39]] as const;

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
  onOpenQuizBank,
  onOpenStory,
  returnToStory = false,
  backLabel = '回首頁',
}: {
  lesson: Lesson;
  progress: Progress;
  onBack: () => void;
  onOpenChar: (char: string) => void;
  onOpenQuiz: (quizIndex: number) => void;
  onOpenQuizBank?: () => void;
  onOpenStory: () => void;
  returnToStory?: boolean;
  backLabel?: string;
}) {
  const stations = buildStations(lesson);
  const lastStation = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!returnToStory) return;
    const frame = requestAnimationFrame(() => {
      const station = lastStation.current;
      if (!station || station.disabled) return;
      station.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      station.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [returnToStory]);
  const firstUnlearned = lesson.chars.find((c) => !isLearned(progress, lesson.id, c.char))?.char;
  const clay = true;
  // The same clay assets are used throughout. Longer courses get wider
  // spacing instead of stacking targets on the short tutorial trail.
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 375px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 375px)');
    const update = () => setNarrow(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const dense = stations.length > 12 || (narrow && stations.length >= 12);
  const desktopPoints = dense ? longTrail(stations.length, tabletSweep) : distributeTrail(tabletTrail, stations.length, 1024 / 768, tabletBlocked);
  const mobilePoints = dense ? longTrail(stations.length, phoneSweep) : distributeTrail(phoneTrail, stations.length, 390 / 844, phoneBlocked);
  if (!dense && stations.length === 12) {
    // Two readable rows with a separate bend. The phone canvas is at least
    // 730px tall, so the turn leaves room for the station and its label.
    const phoneTwelve: Point[] = [
      [10, 48], [27, 47.9], [44, 48.3], [61, 49], [78, 49.9], [90, 60.4],
      [78, 70.1], [61, 67.8], [44, 67.2], [27, 66.5], [10, 67.2], [53, 82],
    ];
    mobilePoints.splice(0, mobilePoints.length, ...phoneTwelve);
    desktopPoints[10] = [37.5, desktopPoints[10][1]];
    desktopPoints[11] = [42, 82];
  }
  const resume = () => {
    // Continue invokes the same existing action as the reachable station.
    const next = stations.find((st) => st.kind === 'char'
      ? st.char === firstUnlearned
      : st.kind === 'quiz'
        ? quizUnlocked(lesson, progress, st.quizIndex) && quizStarsOf(progress, lesson.id, st.quizIndex) === 0
        : storyUnlocked(lesson, progress));
    if (next?.kind === 'char') onOpenChar(next.char);
    if (next?.kind === 'quiz') onOpenQuiz(next.quizIndex);
    if (next?.kind === 'story') onOpenStory();
  };
  const canContinue = Boolean(firstUnlearned)
    || lesson.quizzes.some((_, i) => quizUnlocked(lesson, progress, i) && !quizStarsOf(progress, lesson.id, i))
    || (storyUnlocked(lesson, progress) && !progress.storyRead[lesson.id]);
  const starSlots = lesson.quizzes.length * 3;
  const [lockedNotice, setLockedNotice] = useState('');
  const hintLocked = (text: string) => { setLockedNotice(text); say(text); };
  const earned = lessonQuizStarTotal(progress, lesson.id);
  return (
    <main className={`screen map-screen clay-lesson-map${dense ? ' clay-lesson-map-dense' : ''}`}
      style={{ '--dense-rows-tablet': Math.ceil(stations.length / tabletSweep.length), '--dense-rows-phone': Math.ceil(stations.length / phoneSweep.length) } as CSSProperties}>
      <header className="topbar">
        <button type="button" className="round-btn ui-icon-btn" data-ui="icon-btn" aria-label={backLabel} onClick={onBack}>
          <Art id={clay ? "ui/stage-skins/back" : "ui/arrow-left"} alt="左箭頭" decorative />
        </button>
        <h1 className="map-title" style={{ '--title-em': lesson.title.length + 5.5 } as CSSProperties}>
          {lesson.lesson === 0 ? '首課' : `第 ${lesson.lesson} 課`}〈{lesson.title}〉
        </h1>
        {clay ? <div className="r3-map-rewards">
          <div className="r3-map-hearts" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => <Art key={i} id={i === 3 ? 'ui/heart-broken' : 'ui/heart'} decorative />)}
          </div>
          <div className="clay-map-stars" data-testid="map-star-slots" aria-label={`本課已得 ${earned} 顆星`}>
          <ArtStars count={Math.min(earned, starSlots)} empty={Math.max(0, starSlots-earned)} />
        </div></div> : <span className="topbar-spacer" />}
      </header>
      {clay && <>
        <Art id="ui/stage-skins/map-kids-full" className="clay-map-kids" decorative />
        <Art id="ui/stage-skins/map-mascot" className="clay-map-mascot" decorative />
        {canContinue && <button className="clay-map-next" type="button" aria-label="繼續這一課" onClick={resume}>
          <Art id="ui/stage-skins/map-next" decorative />
          <span>繼續學習</span>
        </button>}
      </>}
      <div className="map-companions"><CompanionStage roles={['aju']} category="prompt" testId="map-companions" /></div>
      <p className="sr-only" role="status">{lockedNotice}</p>
      {dense && <div className="map-scroll-row">
        <button className="chip-btn ui-chip map-scroll-cue" data-ui="chip" type="button" onClick={() => {
          const story = lastStation.current;
          story?.focus({ preventScroll: true });
          story?.scrollIntoView({ block: 'center' });
        }}>往下還有故事書</button>
      </div>}
      <div className="map-path">
        {<svg className="dense-map-trail" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          {(['tablet', 'phone'] as const).map(variant => {
            const d = trailLine(variant === 'tablet' ? desktopPoints : mobilePoints);
            return <g key={variant} className={`dense-map-trail-${variant}`}>
              <path d={d} className="dense-map-trail-edge" vectorEffect="non-scaling-stroke" />
              <path d={d} id={`long-trail-${variant}`} className="dense-map-trail-clay" vectorEffect="non-scaling-stroke" />
              <path d={d} className="dense-map-trail-highlight" vectorEffect="non-scaling-stroke" />
            </g>;
          })}
        </svg>}
        {stations.map((st, i) => {
          const style = {
            ...(clay ? {'--map-x': `${desktopPoints[i][0]}%`, '--map-y': `${desktopPoints[i][1]}%`, '--map-mx': `${mobilePoints[i][0]}%`, '--map-my': `${mobilePoints[i][1]}%`} : {}),
          } as CSSProperties;
          if (st.kind !== 'char') {
            const isQuiz = st.kind === 'quiz';
            const isBank = st.kind === 'quizBank';
            const unlocked = isQuiz
              ? quizUnlocked(lesson, progress, st.quizIndex)
              : storyUnlocked(lesson, progress);
            const stars = isQuiz ? quizStarsOf(progress, lesson.id, st.quizIndex) : 0;
            const done = isQuiz ? stars > 0 : isBank ? false : Boolean(progress.storyRead[lesson.id]);
            const state = done ? 'done' : unlocked ? 'unlocked' : 'locked';
            return (
              <div key={i} className="station-wrap" style={style} onClick={!unlocked ? () => hintLocked(isQuiz ? "先學完這一段的字喔" : "先完成生字和小測驗喔") : undefined}>
                <button
                  type="button"
                  className={`station station-special station-${state}`}
                  ref={st.kind === 'story' ? lastStation : undefined}
                  data-testid={isQuiz ? 'quiz-station' : isBank ? 'quiz-bank-station' : 'story-station'}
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
                  onClick={() => (isQuiz ? onOpenQuiz(st.quizIndex) : isBank ? onOpenQuizBank?.() : onOpenStory())}
                >
                  <span className="station-icon">{clay ? <Art id={`ui/stage-skins/map-${state === 'unlocked' ? 'current' : state}`} decorative /> : isQuiz ? <Art id="ui/balloon" alt="氣球" decorative /> : <Art id="ui/book" alt="故事書" decorative />}</span>
                  <span className="station-label">
                    {st.label}
                    {!unlocked && !clay && <> <Art id="ui/lock" alt="鎖頭" decorative /></>}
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
          // 看板 #145：QA 模式生字站點全部可直達；正式模式照進度鎖。
          const state = learned ? 'learned' : current || isQaMode() ? 'current' : 'locked';
          return (
            <div key={i} className="station-wrap" style={style} onClick={state === "locked" ? () => hintLocked("先學完前面的字喔") : undefined}>
              <button
                type="button"
                className={`station station-${state}`}
                data-testid="station"
                data-char={st.char}
                data-state={state}
                disabled={state === 'locked'}
                aria-label={
                  learned ? `${st.char}，學過了` : current ? `${st.char}，現在學這個` : state === 'current' ? `${st.char}，QA 跳關` : `${st.char}，還沒解鎖`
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

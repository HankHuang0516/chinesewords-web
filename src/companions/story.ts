// 主線故事「捏一個好朋友」（docs/companions/story.md 幼稚園ㄅㄆㄇ）：
// 每學會一組注音，圓圓多一個本領。本領由既有進度推導，不新增存檔欄位，
// 舊存檔直接相容、重開保留。
import { learnedCount, type Progress } from '../progress/progress';
import type { LessonIndexEntry } from '../data/types';

export interface StoryStage {
  lessonIndex: number; // 0 起，第幾組
  ability: string; // 學會這一組多出的本領
  segment: string; // 這一組學會後的故事一段（已完成敘述，給大人/畫面看的短句）
  upcomingSegment: string; // 這一組還沒學會時的故事一段（未完成敘述，不可寫成已學會）
}

// 10 組關卡、10 個本領：揮手→跳→轉圈→拍手（story.md 明列前段），
// 之後抱抱、搖一搖、唱歌、跳舞、開大門、謝謝揮手（story.md 後段唱歌跳舞、打開大門）。
// segment 只在該組已學會時顯示；還沒學會（首頁下一組、LessonMap 未學）一律用
// upcomingSegment 的「想學」未完成敘述，避免與「下一組學會…」自相矛盾。
export const STORY_STAGES: Omit<StoryStage, 'lessonIndex'>[] = [
  { ability: '揮手', segment: '圓圓剛捏好，學會揮手打招呼。', upcomingSegment: '圓圓剛捏好，想學揮手打招呼。' },
  { ability: '跳', segment: '圓圓學會跳一下，好開心。', upcomingSegment: '圓圓想學跳一下，跳完好開心。' },
  { ability: '轉圈', segment: '圓圓學會轉圈，轉得圓圓的。', upcomingSegment: '圓圓想學轉圈，轉得圓圓的。' },
  { ability: '拍手', segment: '圓圓學會拍手，去野餐囉。', upcomingSegment: '下一站野餐，圓圓想學拍手。' },
  { ability: '抱抱', segment: '圓圓學會抱抱，去農場玩。', upcomingSegment: '下一站農場，圓圓想學抱抱。' },
  { ability: '搖一搖', segment: '圓圓學會搖一搖，坐小火車。', upcomingSegment: '下一站小火車，圓圓想學搖一搖。' },
  { ability: '唱歌', segment: '圓圓學會唱歌，慢慢唱。', upcomingSegment: '圓圓想學唱歌，慢慢唱給你聽。' },
  { ability: '跳舞', segment: '圓圓學會跳舞，跟著音樂動。', upcomingSegment: '圓圓想學跳舞，跟著音樂動。' },
  { ability: '開大門', segment: '圓圓學會開大門，聽聽外面的聲音。', upcomingSegment: '圓圓想學開大門，聽聽外面的聲音。' },
  { ability: '謝謝揮手', segment: '圓圓謝謝你，揮揮手說再見。', upcomingSegment: '圓圓想學揮手說謝謝，跟你說再見。' },
];

/** 這一組是否學會：該組每個符號都學過（learnedAt）。 */
export function isLessonLearned(progress: Progress, lesson: LessonIndexEntry): boolean {
  const total = [...lesson.chars].length;
  return total > 0 && learnedCount(progress, lesson.id) >= total;
}

export interface StoryProgress {
  /** 已學會的組數（照關卡順序連續計算，跳組不灌水） */
  completedGroups: number;
  /** 已得到的本領（順序照 STORY_STAGES） */
  abilities: string[];
  /** 下一個本領（全部學會為 null） */
  nextAbility: string | null;
  /** 目前進行到哪一段故事（下一組的 upcomingSegment 未完成敘述；全完成為最後一段已完成敘述） */
  currentSegment: string;
}

export function storyProgress(progress: Progress, lessons: LessonIndexEntry[]): StoryProgress {
  const ready = lessons.filter((l) => l.ready);
  let completed = 0;
  for (const lesson of ready) {
    if (!isLessonLearned(progress, lesson)) break;
    completed++;
  }
  const capped = Math.min(completed, STORY_STAGES.length);
  return {
    completedGroups: capped,
    abilities: STORY_STAGES.slice(0, capped).map((s) => s.ability),
    nextAbility: capped < STORY_STAGES.length ? STORY_STAGES[capped].ability : null,
    currentSegment:
      capped < STORY_STAGES.length
        ? STORY_STAGES[capped].upcomingSegment
        : STORY_STAGES[STORY_STAGES.length - 1].segment,
  };
}

/** 某一組（0 起）的故事段與本領，LessonMap 用。 */
export function storyStageFor(lessonIndex: number): StoryStage {
  const i = Math.max(0, Math.min(lessonIndex, STORY_STAGES.length - 1));
  return { lessonIndex: i, ...STORY_STAGES[i] };
}

// 主線故事「小鎮的招牌字」（看板 #88，規格 design/companions story.md）。
// 一課找回一批字＝一塊招牌亮起；進度由既有 Progress 推導，不改存檔格式，
// 舊存檔相容、重開 App 保留。不鎖課、不影響已解鎖進度。
import { learnedCount, type Progress } from '../progress/progress';

export interface TownSign { lessonId: string; lit: boolean; learned: number; total: number }
export interface TownState { signs: TownSign[]; litCount: number; totalSigns: number; celebration: boolean; storyLine: string }

export function townState(progress: Progress, lessons: readonly { id: string; chars: string | readonly string[] }[]): TownState {
  const signs = lessons.map((l) => {
    const learned = learnedCount(progress, l.id);
    return { lessonId: l.id, lit: [...l.chars].length > 0 && learned >= [...l.chars].length, learned, total: [...l.chars].length };
  });
  const litCount = signs.filter((s) => s.lit).length;
  const celebration = signs.length > 0 && litCount === signs.length;
  const ratio = signs.length ? litCount / signs.length : 0;
  const storyLine = celebration
    ? '最後一塊招牌亮起來，大家辦慶祝會！'
    : litCount === 0
      ? '風把招牌的字吹走了，我們一起找回來。'
      : ratio < 0.5
        ? `小鎮亮起 ${litCount} 塊招牌了，繼續找字。`
        : `半個小鎮亮了，已經 ${litCount} 塊招牌。`;
  return { signs, litCount, totalSigns: signs.length, celebration, storyLine };
}

// 10–15 分鐘休息提醒：以實際遊玩時間計（呼叫端只在畫面可見且有互動時累計），
// 只提醒一次、同日不重複催、不擋題目、不倒數不懲罰。
export const REST_AFTER_SECONDS = 12 * 60;
export interface RestState { playedSeconds: number; remindedOn: string | null }
export function shouldRemindRest(state: RestState, today: string): boolean {
  return state.playedSeconds >= REST_AFTER_SECONDS && state.remindedOn !== today;
}
export function markRestReminded(_state: RestState, today: string): RestState {
  return { playedSeconds: 0, remindedOn: today };
}

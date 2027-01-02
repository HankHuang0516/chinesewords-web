import { hasStarted, type Progress } from '../progress/progress';
import type { LessonIndex } from '../data/types';

export const SUPPORT_STAR_THRESHOLD = 40;
export const SUPPORT_URL = 'https://www.facebook.com/twopiggyhavefun/subscribe/';
export const SUPPORT_COPY = '感謝使用幼稚園ㄅㄆㄇ！我們致力提供許多優質教育服務的功能，但精力有限，需要您的支持。加入我們的「兩隻小豬福利社」，每個月 30 元的教育基金，讓我們繼續為您服務，並且開放更多功能。';
/** 手機沒登入臉書時，訂閱連結會停在粉專首頁（看板 #963）。給家長看的字，不念出來。 */
export const SUPPORT_LOGIN_HELP = '請先登入臉書再按。會打開主辦粉專「兩隻小豬」，沒有走錯；沒看到訂閱畫面，登入後回這頁再按一次。';

/** 從鎖住的關點進來才顯示（一句一行），放在 SUPPORT_COPY 前面；內容要跟 isLessonSupportLocked 的規則一樣。 */
export const SUPPORT_LOCKED_NOTE = ['這一關要加入後才能玩。', '已經學過注音的關都可以繼續玩。'];

/** Local self-confirmation only. A future entitlement integration belongs here. */
export function isSupporter(progress: Progress): boolean { return progress.supporterConfirmed === true; }

export function confirmSupporter(progress: Progress, confirmed: boolean): Progress {
  return { ...progress, supporterConfirmed: confirmed };
}

// 與國小 #222 同口徑：舊備份的課號保留，但不存在於現行索引的星不計入。
// 40 星口徑（看板卡 1632 附帶確認）：只算索引內 1–10 關，11–20 星星不計入門檻。
export function totalQuizStars(progress: Progress, index?: LessonIndex): number {
  const known = index ? new Set(index.grades.flatMap(g => g.terms.flatMap(t => t.lessons.map(l => l.id)))) : null;
  return Object.entries(progress.quizStars)
    .filter(([id]) => known === null || known.has(id))
    .flatMap(([, stars]) => stars)
    .reduce((sum, n) => sum + (Number.isFinite(n) && n > 0 ? n : 0), 0);
}

export function isLessonSupportLocked(progress: Progress, lessonId: string, total = totalQuizStars(progress)): boolean {
  // 已開始（含 11–20 startedAt）不中途鎖；舊存檔已學過／有星同樣不鎖。
  return !isSupporter(progress) && total >= SUPPORT_STAR_THRESHOLD
    && !hasStarted(progress, lessonId);
}

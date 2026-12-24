import { learnedCount, lessonQuizStarTotal, type Progress } from '../progress/progress';

export const SUPPORT_STAR_THRESHOLD = 40;
export const SUPPORT_URL = 'https://www.facebook.com/twopiggyhavefun/subscribe/';
export const SUPPORT_COPY = '感謝使用國小認字寫字！我們致力提供許多優質教育服務的功能，但精力有限，需要您的支持。加入我們的「兩隻小豬福利社」，每個月 30 元的教育基金，讓我們繼續為您服務，並且開放更多功能。';
/** 手機沒登入臉書時，訂閱連結會停在粉專首頁（看板 #963）。給家長看的字，不念出來。 */
export const SUPPORT_LOGIN_HELP = '請先登入臉書再按。會打開主辦粉專「兩隻小豬」，沒有走錯；沒看到訂閱畫面，登入後回這頁再按一次。';

/** 從鎖住的課點進來才顯示（一句一行），放在 SUPPORT_COPY 前面；內容要跟 isLessonSupportLocked 的規則一樣。 */
export const SUPPORT_LOCKED_NOTE = ['這一課要加入後才能玩。', '已經學過字的課都可以繼續玩。'];

/** Local self-confirmation only. A future entitlement integration belongs here. */
export function isSupporter(progress: Progress): boolean { return progress.supporterConfirmed === true; }

export function confirmSupporter(progress: Progress, confirmed: boolean): Progress {
  return { ...progress, supporterConfirmed: confirmed };
}

// 看板 #222：傳入已知課清單時，orphan 課（已不存在）的星數不計入總星。
export function totalQuizStars(progress: Progress, knownLessonIds?: Iterable<string>): number {
  const ids = knownLessonIds ? [...knownLessonIds] : Object.keys(progress.quizStars);
  return ids.reduce((sum, id) => sum + lessonQuizStarTotal(progress, id), 0);
}

export function isLessonSupportLocked(progress: Progress, lessonId: string, total = totalQuizStars(progress)): boolean {
  return !isSupporter(progress) && total >= SUPPORT_STAR_THRESHOLD
    && learnedCount(progress, lessonId) === 0
    && !(progress.quizStars[lessonId]?.some(n => n > 0));
}

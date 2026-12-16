// 10–15 分鐘休息提醒：實際遊玩時間計（前景＋有互動才算，閒置/切背景不灌水），
// 只溫和提醒一次、不擋關卡、不倒數不懲罰；同日再進來不重複催、不提連續天數。

/** 觸發門檻：12 分鐘（落在 10–15 分鐘規格內）。 */
export const REST_AFTER_MS = 12 * 60 * 1000;
/** 超過這麼久沒互動視為閒置，該段時間不計。 */
export const IDLE_AFTER_MS = 60 * 1000;

export interface PlayClock {
  /** 累計實際遊玩毫秒 */
  activeMs: number;
  /** 上次 tick 時間（ms epoch），null 表示尚未開始/已暫停 */
  lastTickAt: number | null;
  /** 上次互動時間（ms epoch） */
  lastInteractionAt: number;
}

export function createPlayClock(now: number): PlayClock {
  return { activeMs: 0, lastTickAt: null, lastInteractionAt: now };
}

/**
 * 推進時鐘。visible=false（切背景）不計；距上次互動超過 IDLE_AFTER_MS 的部分不計。
 * 純函式，可控時鐘測試。
 */
export function tickPlayClock(
  clock: PlayClock,
  now: number,
  visible: boolean,
  interacted = false,
): PlayClock {
  const lastInteractionAt = interacted ? now : clock.lastInteractionAt;
  if (clock.lastTickAt === null || !visible) {
    return { activeMs: clock.activeMs, lastTickAt: now, lastInteractionAt };
  }
  const from = clock.lastTickAt;
  // 只計「前景且距上次互動未超過閒置門檻」的那段
  const activeUntil = Math.min(now, clock.lastInteractionAt + IDLE_AFTER_MS);
  const gained = Math.max(0, activeUntil - from);
  return { activeMs: clock.activeMs + gained, lastTickAt: now, lastInteractionAt };
}

export function shouldRemindRest(
  clock: PlayClock,
  remindedOn: string | undefined,
  today: string,
): boolean {
  return clock.activeMs >= REST_AFTER_MS && remindedOn !== today;
}

/** 本地日期字串 YYYY-MM-DD（同日只提醒一次的判斷用）。 */
export function localDateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

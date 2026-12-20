/**
 * 匿名使用事件量測（看板 #431：ㄅㄆㄇ，鏡像 #383 國小實作）。
 *
 * 值班裁決（#431，2026-12-20 16:59，中央指令 #2587）：
 *   Hank 已通過目標圖修訂版（附件 3849～3851），照該版實作；
 *   bpmf 事件模組＋?qa=1 與同一 PR。
 * 沿用 #383 裁決：
 *   (1) 事件名保留 Hank 規格 pay_success，但語意是家長「自行申報確認、
 *       非驗證付款」——App 無法驗證 Facebook 訂閱付款（見 lesson-access.ts
 *       isSupporter 註解：Local self-confirmation only）。彙總欄位加 plan 區分。
 *   (5) ?qa=1 抑制全部事件（一個都不送）；E2E 用專用 src 碼 e2e-431。
 *   (7) src 先格式驗證（只收英數字、連字號、底線，長度上限 64）。
 *   (8) app_open 每日一次去重，return 分桶 D1/D7/D30。
 *
 * 只送匿名欄位：event、src、grade、bucket、plan（＋app 與去重用
 * eventId，皆不含個資）。絕不送個資、裝置 ID、兒童資料、課號、學習進度。
 * 日期只在裝置本地用於每日去重，不送後端（後端以伺服器 Asia/Taipei
 * 日期彙總；送 date 會被後端以 unknown_field 拒絕，見 #383 退回）。
 * 送出失敗時靜默：不影響 App、不打擾使用者、不重試。
 */

import { isQaMode, storageKey } from './qa-mode';

/** 後端接收端點（EClaw #5934 已合併部署；#383 退回修復：舊值
 *  '/api/aihankapps/kids-events' 沒有此路由，POST 會回 404）。 */
export const EVENTS_ENDPOINT = '/api/aihankapps/kids-events/events';

export const APP_ID = 'bpmf';

/** 唯一付費方案：Facebook「兩隻小豬福利社」每月 30 元訂閱。 */
export const PLAN_FB30 = 'fb30' as const;

/** src 格式（裁決 7）：英數字、連字號、底線，長度 1–64。 */
export const SRC_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

const EVENTS_KEY_BASE = 'bpmf-events';

/** 無 src 歸因時的預設來源代碼。 */
export const SRC_DIRECT = 'direct';

export type KidsEventName =
  | 'app_open'
  | 'return'
  | 'first_complete'
  | 'paywall_view'
  | 'pay_click'
  | 'pay_success';

export type ReturnBucket = 'D1' | 'D7' | 'D30';

export interface KidsEventPayload {
  /** 去重用隨機值（UUIDv4），非裝置識別碼。 */
  eventId: string;
  app: typeof APP_ID;
  event: KidsEventName;
  src: string;
  grade?: number;
  bucket?: ReturnBucket;
  plan?: typeof PLAN_FB30;
}

interface EventsState {
  /** 首次歸因的 src（first-touch，之後不再覆寫）。 */
  firstSrc?: string;
  /** 首次開啟日期（return 分桶基準）。 */
  firstDate?: string;
  /** 最近一次已送 app_open 的日期＋src（每日去重鍵）。 */
  lastOpenDate?: string;
  lastOpenSrc?: string;
  /** 最近一次已送 return 的日期（每日最多一次）。 */
  lastReturnDate?: string;
  /** 是否已送過 first_complete（一裝置只送一次）。 */
  firstDone?: boolean;
}

/** ?src= 解析：格式不合直接忽略（不送、不存）。抽成純函式方便測試。 */
export function parseSrc(search: string): string | null {
  try {
    const raw = new URLSearchParams(search).get('src');
    if (raw === null) return null;
    const src = raw.trim();
    return SRC_PATTERN.test(src) ? src : null;
  } catch {
    return null;
  }
}

/** 首次開啟至今的天數 → return 分桶：1 天 D1、2–7 天 D7、8 天以上 D30。 */
export function returnBucket(daysSinceFirstOpen: number): ReturnBucket | null {
  if (!Number.isInteger(daysSinceFirstOpen) || daysSinceFirstOpen < 1) return null;
  if (daysSinceFirstOpen === 1) return 'D1';
  if (daysSinceFirstOpen <= 7) return 'D7';
  return 'D30';
}

function dateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 兩日期（YYYY-MM-DD）相差天數；解析失敗回 null。 */
export function daysBetween(from: string, to: string): number | null {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(from);
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(to);
  if (!a || !b) return null;
  const da = new Date(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const db = new Date(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return null;
  return Math.round((db.getTime() - da.getTime()) / 86_400_000);
}

function newEventId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    /* 掉到備援隨機值。 */
  }
  const hex = () => Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-${hex()}-${hex()}${hex()}${hex()}`;
}

function readState(): EventsState {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(storageKey(EVENTS_KEY_BASE));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as EventsState) : {};
  } catch {
    return {};
  }
}

function writeState(state: EventsState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(storageKey(EVENTS_KEY_BASE), JSON.stringify(state));
  } catch {
    /* 本機存不下時不擋畫面，事件照常嘗試送出。 */
  }
}

/** 當前歸因 src：已歸因的 firstSrc，否則 direct。 */
export function currentSrc(): string {
  return readState().firstSrc ?? SRC_DIRECT;
}

/** initEvents() 設定的 QA 抑制旗標（測試用注入；正式流程另有 isQaMode() 即時檢查）。 */
let qaSuppressed = false;

/** 模組層冪等旗標：StrictMode 開發模式 double-effect 也不重送。 */
let inited = false;

/**
 * 測試專用：重置 initEvents() 的冪等旗標與 QA 抑制旗標。
 * 正式程式不呼叫。
 */
export function resetEventsForTest(): void {
  inited = false;
  qaSuppressed = false;
}

export interface InitEventsOptions {
  /** 預設 location.search；測試可注入。 */
  search?: string;
  /** 預設 new Date()；測試可注入。 */
  today?: Date;
  /** 預設 isQaMode()；測試可注入。 */
  qa?: boolean;
}

/**
 * 啟動時呼叫一次（main.tsx，render 前）：
 *   1. ?qa=1 時抑制全部事件（裁決 5），一個都不送、也不寫歸因。
 *   2. 讀 ?src=，格式驗證通過才寫入 firstSrc；首次歸因後不再覆寫。
 *   3. app_open 每日一次去重（裁決 8；日期＋src 為去重鍵）。
 *   4. 跨日回訪送 return{src,bucket}（裁決 8；每日最多一次）。
 */
export function initEvents(options: InitEventsOptions = {}): void {
  if (inited) return;
  inited = true;
  const qa = options.qa ?? isQaMode();
  if (qa) {
    qaSuppressed = true;
    return;
  }
  const search =
    options.search ?? (typeof location !== 'undefined' ? location.search : '');
  const today = dateString(options.today ?? new Date());
  const state = readState();

  const src = parseSrc(search);
  if (src !== null && !state.firstSrc) state.firstSrc = src;
  const effectiveSrc = state.firstSrc ?? SRC_DIRECT;

  if (!state.firstDate) state.firstDate = today;

  if (state.lastOpenDate !== today || state.lastOpenSrc !== effectiveSrc) {
    sendEvent('app_open', { src: effectiveSrc });
    state.lastOpenDate = today;
    state.lastOpenSrc = effectiveSrc;
  }

  if (state.firstDate !== today) {
    const days = daysBetween(state.firstDate, today);
    const bucket = days === null ? null : returnBucket(days);
    if (bucket !== null && state.lastReturnDate !== today) {
      sendEvent('return', { src: effectiveSrc, bucket });
      state.lastReturnDate = today;
    }
  }

  writeState(state);
}

export interface SendEventOptions {
  src?: string;
  grade?: number;
  bucket?: ReturnBucket;
  plan?: typeof PLAN_FB30;
}

/**
 * 送一個匿名事件：同源 fetch（沿用 feedback.ts 的寫法），失敗靜默、
 * 不重試。?qa=1 時不送。
 */
export function sendEvent(event: KidsEventName, options: SendEventOptions = {}): void {
  if (qaSuppressed || isQaMode()) return;
  if (typeof fetch !== 'function') return;
  const payload: KidsEventPayload = {
    eventId: newEventId(),
    app: APP_ID,
    event,
    src: options.src ?? currentSrc(),
  };
  if (options.grade !== undefined) payload.grade = options.grade;
  if (options.bucket !== undefined) payload.bucket = options.bucket;
  if (options.plan !== undefined) payload.plan = options.plan;
  try {
    const result = fetch(EVENTS_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }) as unknown as PromiseLike<unknown> | undefined;
    // 量測永不擋畫面：吞掉網路錯誤，不重試。
    if (result && typeof result.then === 'function') {
      result.then(undefined, () => undefined);
    }
  } catch {
    /* 靜默。 */
  }
}

/**
 * 每課首次完成只送一次（#357：第一次完成任一課任一關）。
 * App.tsx 完成處理器（markLearned／recordQuiz／markStoryRead）各呼叫一次。
 * grade 只送年級數字，不送 lessonId。
 */
export function maybeFirstComplete(grade: number): void {
  if (qaSuppressed || isQaMode()) return;
  if (!Number.isInteger(grade) || grade < 1 || grade > 6) return;
  const state = readState();
  if (state.firstDone) return;
  state.firstDone = true;
  writeState(state);
  sendEvent('first_complete', { grade });
}

/** 看到支持面板（撞鎖）時送一次。 */
export function paywallView(): void {
  sendEvent('paywall_view');
}

/** 長按成功、前往 Facebook 訂閱頁時送。 */
export function payClick(): void {
  sendEvent('pay_click');
}

/**
 * 「我已加入，解鎖」：家長自行申報確認、非驗證付款。
 * App 無法驗證 Facebook 訂閱付款（lesson-access.ts：Local self-confirmation
 * only），事件名依 Hank 規格保留 pay_success，彙總時須以 plan 區分、
 * 不得解讀為已驗證的付款成功。plan 目前只有一種：fb30（每月 30 元）。
 */
export function paySuccess(plan: typeof PLAN_FB30 = PLAN_FB30): void {
  sendEvent('pay_success', { plan });
}

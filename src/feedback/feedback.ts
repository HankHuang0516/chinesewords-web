/** 看板 #384：家長頁意見回饋送自有中樞（#297 推薦 A）。
 * 只送分類、文字、選填聯絡方式與自動附的 App/BUILD/route/viewport；
 * 不收孩子姓名、學習進度或裝置識別碼。失敗保留在本機佇列，背景自動重送。 */

export const FEEDBACK_CATEGORIES = ['內容錯誤', '聲音', '操作', '建議', '其他'] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_MESSAGE_MAX = 1000;
export const FEEDBACK_CONTACT_MAX = 120;
export const FEEDBACK_ENDPOINT = '/api/aihankapps/hub/feedback';
const QUEUE_KEY = 'parent-feedback-queue-v1';
const SENT_KEY = 'parent-feedback-sent-v1';

export interface FeedbackPayload {
  app: string;
  category: FeedbackCategory;
  message: string;
  contact?: string;
  build?: string;
  route: string;
  viewport: string;
  /** 蜜罐：真人不會填，機器人填了後端直接丟棄。 */
  website: string;
  /** 同一則重送沿用同 id，後端去重。 */
  clientId: string;
}

export function validateFeedback(message: string, contact: string): string | null {
  const text = message.trim();
  if (!text) return '請先寫下想告訴我們的事。';
  if (text.length > FEEDBACK_MESSAGE_MAX) return `內容太長了，請縮短到 ${FEEDBACK_MESSAGE_MAX} 字以內。`;
  if (contact.trim().length > FEEDBACK_CONTACT_MAX) return `聯絡方式太長了，請縮短到 ${FEEDBACK_CONTACT_MAX} 字以內。`;
  return null;
}

function readQueue(): FeedbackPayload[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: FeedbackPayload[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-20)));
  } catch {
    /* 本機存不下時不擋畫面，送出流程照常嘗試。 */
  }
}

export function queuedFeedbackCount(): number {
  return readQueue().length;
}

/** 同內容短時間重複送出視為同一則（去重），回傳是否已送過。 */
export function alreadySent(payload: FeedbackPayload): boolean {
  try {
    const raw = localStorage.getItem(SENT_KEY);
    const sent: Record<string, number> = raw ? JSON.parse(raw) : {};
    const key = `${payload.app}|${payload.category}|${payload.message.trim()}`;
    const at = sent[key];
    return typeof at === 'number' && Date.now() - at < 10 * 60 * 1000;
  } catch {
    return false;
  }
}

function markSent(payload: FeedbackPayload) {
  try {
    const raw = localStorage.getItem(SENT_KEY);
    const sent: Record<string, number> = raw ? JSON.parse(raw) : {};
    sent[`${payload.app}|${payload.category}|${payload.message.trim()}`] = Date.now();
    const entries = Object.entries(sent).slice(-50);
    localStorage.setItem(SENT_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    /* ignore */
  }
}

async function postFeedback(payload: FeedbackPayload): Promise<boolean> {
  try {
    const response = await fetch(FEEDBACK_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** 送出一則；失敗進佇列背景重送。回傳 true=已送達，false=已保留待自動送。 */
export async function submitFeedback(payload: FeedbackPayload): Promise<boolean> {
  if (await postFeedback(payload)) {
    markSent(payload);
    return true;
  }
  const queue = readQueue();
  if (!queue.some((item) => item.clientId === payload.clientId)) {
    queue.push(payload);
    writeQueue(queue);
  }
  scheduleFlush();
  return false;
}

let flushTimer: number | undefined;

/** 背景自動重送佇列（間隔拉長，最長約 30 秒一輪），不叫家長重試。 */
export function scheduleFlush(delayMs = 5000) {
  if (typeof window === 'undefined' || flushTimer !== undefined) return;
  flushTimer = window.setTimeout(() => {
    flushTimer = undefined;
    void flushFeedbackQueue().then((remaining) => {
      if (remaining > 0) scheduleFlush(Math.min(delayMs * 2, 30_000));
    });
  }, delayMs);
}

export async function flushFeedbackQueue(): Promise<number> {
  const queue = readQueue();
  if (queue.length === 0) return 0;
  const remaining: FeedbackPayload[] = [];
  for (const item of queue) {
    if (await postFeedback(item)) markSent(item);
    else remaining.push(item);
  }
  writeQueue(remaining);
  return remaining.length;
}

export function newClientId(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `fb-${Date.now().toString(36)}-${random}`;
}

export async function readBuildHash(): Promise<string | undefined> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}BUILD.txt`, { cache: 'no-store' });
    if (!response.ok) return undefined;
    const text = await response.text();
    const match = text.match(/[0-9a-f]{7,40}/i);
    return match ? match[0] : undefined;
  } catch {
    return undefined;
  }
}

import type { Lesson, LessonIndex } from './types';

const cache = new Map<string, Promise<unknown>>();

// 下載失敗自動重試：1、2、4、8 秒…之後維持 8 秒，一直試到成功，
// 畫面只顯示載入中，不出現「請稍後再試」（WEB-PLAN 第 10 節）。
export const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000];

export async function fetchJsonWithRetry<T>(
  url: string,
  delays: number[] = RETRY_DELAYS_MS,
  doFetch: typeof fetch = fetch,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<T> {
  let attempt = 0;
  for (;;) {
    try {
      const r = await doFetch(url);
      if (!r.ok) throw new Error(`載入失敗 ${url} HTTP ${r.status}`);
      return (await r.json()) as T;
    } catch (e) {
      const delay = delays[Math.min(attempt, delays.length - 1)];
      attempt += 1;
      await sleep(delay);
      void e;
    }
  }
}

function fetchJson<T>(url: string): Promise<T> {
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetchJsonWithRetry<T>(url);
    cache.set(url, p);
  }
  return p;
}

// content 跟著 Vite base 走（/AiHankApps/chinesewords/content/…），
// 每課 JSON 進了那一課才下載（loadLesson 只在進課時呼叫）。
const CONTENT_BASE = `${import.meta.env.BASE_URL}content/`;

export function loadIndex(): Promise<LessonIndex> {
  return fetchJson<LessonIndex>(`${CONTENT_BASE}index.json`);
}

export function loadLesson(id: string): Promise<Lesson> {
  return fetchJson<Lesson>(`${CONTENT_BASE}${id}.json`);
}

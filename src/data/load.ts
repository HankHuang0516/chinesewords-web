import type { Lesson, LessonIndex } from './types';

const cache = new Map<string, Promise<unknown>>();

function fetchJson<T>(url: string): Promise<T> {
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`載入失敗 ${url} HTTP ${r.status}`);
      return r.json() as Promise<T>;
    });
    cache.set(url, p);
  }
  return p;
}

export function loadIndex(): Promise<LessonIndex> {
  return fetchJson<LessonIndex>('content/index.json');
}

export function loadLesson(id: string): Promise<Lesson> {
  return fetchJson<Lesson>(`content/${id}.json`);
}

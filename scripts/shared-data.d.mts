// 看板卡 1571：scripts/shared-data.mjs 的型別宣告（tests 以 TS import 它）。
export const SHARED_DATA_FILES: string[];
export function mergeSharedData<T>(base: T, extra: unknown, fileA: string, fileB: string, override?: boolean): T;
export function loadSharedJson<T = any>(rel: string, root?: string): T;
export function readJsonShared<T = any>(rel: string, root?: string): T;

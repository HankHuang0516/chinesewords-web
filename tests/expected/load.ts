// 看板 #324：全站總數改每出版社＋年級一個預期檔，避免平行年級 PR 互撞同一行。
// 新增年級步驟：只新增 tests/expected/<publisher>-g<grade>.json 一檔
// （publisher、grade、lessons、chars、strokes、words、sentences、quizItems、storyPages），
// 不改 board183／board209 測試共用行。缺檔、多檔、重複 id 都會讓測試失敗。
// 註：康軒二下（看板卡 1547）錄音未齊 ready:false，不放 kangxuan-g2.json
// （實數記在 tests/expected/README.md）；開放時新增，
// 康軒二上（看板卡 1546）合併時須把二上實數加總進同一檔。
import { readdirSync, readFileSync } from 'node:fs';

export interface ExpectedGrade {
  publisher: string;
  grade: number;
  lessons: number;
  chars: number;
  strokes: number;
  words: number;
  sentences: number;
  quizItems: number;
  storyPages: number;
}

export const METRICS = ['lessons', 'chars', 'strokes', 'words', 'sentences', 'quizItems', 'storyPages'] as const;
export type Metric = (typeof METRICS)[number];
export type Totals = Record<Metric, number>;

export function gradeKeyOfLessonId(id: string): string {
  const m = id.match(/^(nani|hanlin|kangxuan)-g(\d)-/);
  // legacy k1／k1b（康軒一下／一上）不符新格式，仍歸 kangxuan-g1。
  return m ? `${m[1]}-g${m[2]}` : 'kangxuan-g1';
}

export function loadExpected(dir = 'tests/expected'): Map<string, ExpectedGrade> {
  const out = new Map<string, ExpectedGrade>();
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const e = JSON.parse(readFileSync(`${dir}/${name}`, 'utf-8')) as ExpectedGrade;
    const key = `${e.publisher}-g${e.grade}`;
    if (name !== `${key}.json`) throw new Error(`預期檔檔名與 id 不符：${name} vs ${key}`);
    if (out.has(key)) throw new Error(`預期檔重複 id：${key}`);
    out.set(key, e);
  }
  return out;
}

/** 資料年級集合與預期檔集合必須完全相同：缺檔、多檔都丟錯。 */
export function assertExpectedCovers(expected: Map<string, ExpectedGrade>, dataKeys: Set<string>): void {
  for (const k of dataKeys) if (!expected.has(k)) throw new Error(`缺預期檔：tests/expected/${k}.json`);
  for (const k of expected.keys()) if (!dataKeys.has(k)) throw new Error(`多出對不到資料的預期檔：tests/expected/${k}.json`);
}

export function sumExpected(expected: Map<string, ExpectedGrade>): Totals {
  const tot = Object.fromEntries(METRICS.map((m) => [m, 0])) as Totals;
  for (const e of expected.values()) for (const m of METRICS) tot[m] += e[m];
  return tot;
}

export function emptyTotals(): Totals {
  return Object.fromEntries(METRICS.map((m) => [m, 0])) as Totals;
}

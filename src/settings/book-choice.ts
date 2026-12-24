import { LEGACY_VERSION_IDS, type Publisher } from '../data/catalog';
import { storageKey } from '../support/qa-mode';

// 首頁選的課本版本、年級：家長頁和總複習的預設都從這裡拿，三個地方才會一樣。
const VERSION_KEY = 'chinesewords-version';
const GRADE_KEY = 'chinesewords-grade';

function read(key: string): string | null {
  try { return localStorage.getItem(storageKey(key)); } catch { return null; }
}
function write(key: string, value: string): void {
  try { localStorage.setItem(storageKey(key), value); } catch { /* 存不到就這次有效 */ }
}

export const savedVersionId = (): string | null => read(VERSION_KEY);
export const saveVersionId = (id: string): void => write(VERSION_KEY, id);

export function savedPublisher(): Publisher {
  return LEGACY_VERSION_IDS[savedVersionId() ?? ''] ?? 'kangxuan';
}

/** 首頁點過的年級；沒點過回 null。 */
export function savedGrade(): number | null {
  const grade = Number(read(GRADE_KEY));
  return Number.isInteger(grade) && grade >= 1 && grade <= 6 ? grade : null;
}
export const saveGrade = (grade: number): void => write(GRADE_KEY, String(grade));

import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

type Index = { files: Record<string, string>; warm: string[] };
const scopes = readdirSync('public/voice', { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== 'common').map(d => d.name);
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

// 看板 #809：程式不會播的錄音（「…學完了！」「答對了！…」）不預先下載；會播的字卡和語詞一支都不能少。
test('每一課只預先下載會播的錄音，字卡和語詞都在', () => {
  const unplayed: string[] = [], missing: string[] = [];
  for (const scope of scopes) {
    let index: Index;
    try { index = read(`public/voice/${scope}/index.json`); } catch { continue; }
    const warm = new Set(index.warm);
    for (const [text, file] of Object.entries(index.files)) {
      if (warm.has(file) && (/」學完了！$/.test(text) || text.startsWith('答對了！'))) unplayed.push(`${scope} ${text}`);
    }
    let lesson: { chars?: { say: string }[] };
    try { lesson = read(`public/content/${scope}.json`); } catch { continue; }
    for (const { say } of lesson.chars ?? []) {
      const file = index.files[say];
      if (file && !warm.has(file)) missing.push(`${scope} ${say}`);
    }
  }
  expect(unplayed).toEqual([]);
  expect(missing).toEqual([]);
});

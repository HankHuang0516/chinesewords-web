import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// 看板 #1060：「我和你」的「和」畫面標 ㄏㄢˋ，舊錄音卻念 ㄏㄜˊ。
// 換成老師錄音的句子，清單讀音要跟畫面一樣；還沒重錄的不在老師清單裡，不會算進來。
type Ruby = { c: string; z: string | null }[];
type Entry = { text: string; zhuyin: string; file: string; alias?: boolean };
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const han = (t: string) => [...t].filter((c) => /[\u4e00-\u9fff]/.test(c));
const heReadings = (chars: string[], readings: (string | null)[]) => readings.filter((_, i) => chars[i] === '和');

function screenReadings(): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      if (node.length && node.every((x) => x && typeof x === 'object' && 'c' in x && 'z' in x)) {
        const own = (node as Ruby).filter((x) => /[\u4e00-\u9fff]/.test(x.c));
        const text = own.map((x) => x.c).join('');
        if (text.includes('和')) out.set(text, heReadings(own.map((x) => x.c), own.map((x) => x.z)).join(' '));
      } else node.forEach(walk);
    } else if (node && typeof node === 'object') Object.values(node).forEach(walk);
  };
  for (const f of readdirSync('public/content')) if (f.endsWith('.json')) walk(json(`public/content/${f}`));
  return out;
}

function wrong(entries: Entry[], screen: Map<string, string>): string[] {
  return entries.flatMap((e) => {
    const chars = han(e.text), key = chars.join('');
    const want = screen.get(key) ?? (key.startsWith('答對了') ? screen.get(key.slice(3)) : undefined);
    if (!want) return [];
    const got = heReadings(chars, e.zhuyin.split(' ').map((z) => z.replace(/[^ㄅ-ㄩˊˇˋ˙]/g, '')).filter(Boolean)).join(' ');
    return got === want ? [] : [`${e.text}：畫面 ${want}，清單 ${got}`];
  });
}

it('老師錄音的「和」，清單讀音跟畫面一樣', () => {
  const teacher = new Set(readFileSync('docs/voice/teacher-files-20261225.txt', 'utf8').split('\n').map((x) => x.trim()));
  const entries = readdirSync('docs/voice').filter((f) => /^manifest.*\.json$/.test(f) && !f.includes('provenance'))
    .flatMap((f) => { const d = json(`docs/voice/${f}`); return (Array.isArray(d) ? d : d.entries) as Entry[]; })
    .filter((e) => !e.alias && e.text.includes('和') && teacher.has(e.file.replace('public/voice/', '')));
  const screen = screenReadings();
  expect(entries.length).toBeGreaterThanOrEqual(25);
  expect(wrong(entries, screen)).toEqual([]);
  const sample = entries.find((e) => e.text === '我和你玩')!;
  expect(wrong([{ ...sample, zhuyin: sample.zhuyin.replace('ㄏㄢˋ', 'ㄏㄜˊ') }], screen)).toHaveLength(1);
});

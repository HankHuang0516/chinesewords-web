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

// 2027-01-01 定案：「和」當「跟、與」用，全站（不分出版社、冊別）一律ㄏㄢˋ；別的音只能出現在下面這些詞裡。
// 課文出現新的詞（例如「和談」）會紅：先查《簡編本》，是詞就加進來，是連詞就把課文改成ㄏㄢˋ。
const OTHER: Record<string, string[]> = {
  'ㄏㄜˊ': ['和平', '和氣', '和好', '和諧', '和緩', '和藹', '和煦', '和尚', '和風', '和暖', '和睦', '和解', '和善', '和談', '和樂', '和服',
    '溫和', '柔和', '祥和', '調和', '緩和', '平和', '謙和', '隨和', '融和', '共和', '飽和', '言和', '昭和草', '親和力', '心平氣和', '風和日麗'],
  'ㄏㄨㄛˋ': ['和麵', '和稀泥', '攪和', '攙和'], 'ㄏㄜˋ': ['唱和', '附和', '應和', '曲高和寡'], '˙ㄏㄨㄛ': ['暖和'], 'ㄏㄨˊ': ['和牌'],
};
// 反過來：這些詞裡的「和」不是連詞，標成ㄏㄢˋ就是錯。「和牌友」「和牌子」的和是連詞，不算。
const NOT_HAN = /和牌(?![友子照])|(?<=[溫柔])和|和諧/g;
function strayHe(node: unknown, out: string[] = []): string[] {
  if (Array.isArray(node)) {
    if (node.length > 1 && node.every((x) => x && typeof x === 'object' && 'c' in x && 'z' in x)) {
      const text = (node as Ruby).map((x) => x.c).join('');
      (node as Ruby).forEach((x, i) => {
        if (x.c !== '和' || !x.z) return;
        if (x.z === 'ㄏㄢˋ') { if ([...text.matchAll(NOT_HAN)].some((m) => m.index === i)) out.push(`${text}：和 ${x.z}`); return; }
        const ok = (OTHER[x.z] ?? []).some((w) => text.startsWith(w, i - w.indexOf('和')) && i >= w.indexOf('和'));
        if (!ok || /^和(風玩|好朋友)/.test(text.slice(i))) out.push(`${text}：和 ${x.z}`);
      });
    } else node.forEach((x) => strayHe(x, out));
  } else if (node && typeof node === 'object') Object.values(node).forEach((x) => strayHe(x, out));
  return out;
}

it('課文的「和」當跟、與用時一律ㄏㄢˋ，其他音只在該念那個音的詞裡', () => {
  const bad = readdirSync('public/content').filter((f) => f.endsWith('.json'))
    .flatMap((f) => strayHe(json(`public/content/${f}`)).map((x) => `${f} ${x}`));
  expect(bad).toEqual([]);
  const ruby = (t: string, z: string) => [...t].map((c) => ({ c, z: c === '和' ? z : /[一-鿿]/.test(c) ? 'ㄅ' : null }));
  // 故意標錯要抓得到：句中、句首、引號旁、撞到「和風」「和好」的
  for (const t of ['牛奶和雞蛋', '和朋友野餐', '看見「忌」和「妒」', '我喜歡和風玩。', '和好朋友玩']) expect(strayHe(ruby(t, 'ㄏㄜˊ')), t).toHaveLength(1);
  for (const t of ['世界和平', '個性溫和。', '態度和氣', '兩人和好了']) expect(strayHe(ruby(t, 'ㄏㄜˊ')), t).toEqual([]);
  expect(strayHe(ruby('媽媽和麵', 'ㄏㄨㄛˋ'))).toEqual([]);
  // 「和牌」只念ㄏㄨˊ：念對不誤抓，標ㄏㄢˋ、ㄏㄜˊ都要抓；「和牌友」是跟牌友，念ㄏㄢˋ
  expect(strayHe(ruby('他和牌了', 'ㄏㄨˊ'))).toEqual([]);
  for (const z of ['ㄏㄢˋ', 'ㄏㄜˊ']) expect(strayHe(ruby('他和牌了', z)), z).toHaveLength(1);
  expect(strayHe(ruby('他和牌友聊天', 'ㄏㄢˋ'))).toEqual([]);
  expect(strayHe(ruby('個性溫和', 'ㄏㄢˋ'))).toHaveLength(1);
});
